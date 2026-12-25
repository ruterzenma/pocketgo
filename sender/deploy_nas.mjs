// NAS에 발송기를 올리고 새로 빌드한다: npm run deploy:sender
// ego-browser에 DSM 로그인이 필요하다. NAS 주소는 sender/nas.local.json({"url": "https://..."})에만 둔다.
// 구독 목록과 보낸 기록(data/)은 NAS에 없을 때만 올린다.
const fs = await import("node:fs/promises");
const base = "__BASE__/";
const NAS = "/docker/pocketgo-sender";
const PROJECT = "pocketgo-sender";
const { url } = JSON.parse(await fs.readFile(base + "nas.local.json", "utf8"));

const NAME = "pocketgo 배포";
const entry = (await listTaskSpaces()).find((s) => s.name === NAME);
const task = !entry ? await createTaskSpace(NAME)
  : entry.ownership === "user" ? await claimTaskSpace(NAME)
  : entry.ownership === "agentDelegatedToUser" ? await takeOverTaskSpace(NAME)
  : await useTaskSpace(NAME);
const page = task.page("p1");
await page.goto(url).catch(() => {});
let logged = false;
for (let i = 0; i < 6 && !logged; i++) {
  logged = await page.evaluate(() => !!window.SYNO?.SDS?.Session?.SynoToken).catch(() => false);
  if (!logged) await new Promise((r) => setTimeout(r, 5000));
}
if (!logged) { await task.handOff(); throw new Error(`DSM 로그인이 필요해요: '${NAME}' 공간에서 로그인해 주세요`); }

const api = (o) => page.evaluate(async (o) => {
  const r = await fetch("/webapi/entry.cgi?SynoToken=" + SYNO.SDS.Session.SynoToken, { method: "POST", body: new URLSearchParams(o) });
  return r.json();
}, o);
const upload = async (rel) => {
  const parts = rel.split("/");
  const name = parts.pop();
  const b64 = (await fs.readFile(base + rel)).toString("base64");
  const r = await page.evaluate(async ({ dir, name, b64 }) => {
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const fd = new FormData();
    for (const [k, v] of Object.entries({ api: "SYNO.FileStation.Upload", version: "2", method: "upload", path: dir, create_parents: "true", overwrite: "true" })) fd.append(k, v);
    fd.append("file", new Blob([bin], { type: "application/octet-stream" }), name);
    return (await fetch("/webapi/entry.cgi?SynoToken=" + SYNO.SDS.Session.SynoToken, { method: "POST", body: fd })).json();
  }, { dir: [NAS, ...parts].join("/"), name, b64 });
  if (!r.success) throw new Error("올리기 실패: " + rel + " " + JSON.stringify(r.error));
};
for (const f of ["Dockerfile", "docker-compose.yml", ".env", "build/sender.mjs"]) await upload(f);
const listed = await api({ api: "SYNO.FileStation.List", version: "2", method: "list", folder_path: JSON.stringify(NAS + "/data") });
const hasLocalList = await fs.access(base + "data/subscribers.json").then(() => true, () => false);
if (!hasLocalList) console.log("올릴 구독 목록 파일 없음 (우체통을 쓰면 괜찮음)");
else if (listed.success ? !listed.data.files.some((f) => f.name === "subscribers.json") : listed.error?.code === 408) {
  await upload("data/subscribers.json");
  console.log("구독 목록 처음 올림");
} else if (!listed.success) throw new Error("data 폴더 확인 실패 " + JSON.stringify(listed.error));

const find = async () => Object.values((await api({ api: "SYNO.Docker.Project", version: "1", method: "list" })).data).find((p) => p.name === PROJECT);
const stream = async (method, id) => {
  await page.evaluate(({ method, id }) => {
    window.__log = ""; window.__done = false;
    const body = new URLSearchParams({ api: "SYNO.Docker.Project", version: "1", method, id: JSON.stringify(id) });
    fetch("/webapi/entry.cgi?SynoToken=" + SYNO.SDS.Session.SynoToken, { method: "POST", body }).then(async (res) => {
      const rd = res.body.getReader(), dec = new TextDecoder();
      for (;;) { const { done, value } = await rd.read(); if (done) break; window.__log += dec.decode(value); }
    }).catch((e) => { window.__log += "ERR " + e; }).finally(() => { window.__done = true; });
  }, { method, id });
  for (let i = 0; i < 100 && !(await page.evaluate(() => window.__done)); i++) await new Promise((r) => setTimeout(r, 2000));
  const { log, done } = await page.evaluate(() => ({ log: window.__log, done: window.__done }));
  console.log(method, log.slice(-400));
  if (!done || !/Exit Code: 0\s*$/.test(log)) throw new Error(`${method} 실패: 발송기가 꺼져 있을 수 있어요. 고친 뒤 다시 배포해 주세요`);
};
let p = await find();
if (!p) {
  const content = await fs.readFile(base + "docker-compose.yml", "utf8");
  const made = await api({ api: "SYNO.Docker.Project", version: "1", method: "create", name: JSON.stringify(PROJECT),
    share_path: JSON.stringify(NAS), content: JSON.stringify(content), enable_service_portal: "false" });
  if (!made.success) throw new Error("프로젝트 만들기 실패 " + JSON.stringify(made.error));
  p = await find();
} else {
  await stream("stop_stream", p.id);
  await stream("clean_stream", p.id);
  // 예전 이미지를 지우지 않으면 옛 코드가 그대로 돈다
  await api({ api: "SYNO.Docker.Image", version: "1", method: "delete", images: JSON.stringify([{ repository: `${PROJECT}-${PROJECT}`, tags: ["latest"] }]) });
}
await stream("build_stream", p.id);
const { status } = await find();
console.log("상태", status);
if (status !== "RUNNING") throw new Error("발송기가 돌고 있지 않아요");
