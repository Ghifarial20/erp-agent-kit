import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { cli, KIT, project } from "./helpers.mjs";

const json = (f) => JSON.parse(readFileSync(f, "utf8"));
const countHooks = (s) => Object.values(s.hooks ?? {}).flat().flatMap((g) => g.hooks).length;

test("versi sama di package.json, plugin.json, dan CHANGELOG", () => {
  const v = json(join(KIT, "package.json")).version;
  assert.equal(json(join(KIT, ".claude-plugin/plugin.json")).version, v);
  assert.match(readFileSync(join(KIT, "CHANGELOG.md"), "utf8"), new RegExp(`## \\[${v.replace(/\./g, "\\.")}\\]`));
});

test("install: menyalin kit, menjaga pengaturan & memori, aman dijalankan ulang", () => {
  const root = project({
    ".claude/settings.json": JSON.stringify({ permissions: { deny: ["Read(./.env)"] }, enabledPlugins: { "erp-agent-kit@erp-agent-kit": true }, hooks: { PreToolUse: [{ matcher: "Bash", hooks: [{ type: "command", command: "echo milik-project" }] }] } }),
    ".claude/agent-memory/qa-engineer/MEMORY.md": "- pelajaran tim\n",
  }, { erp: false });
  assert.equal(cli(["install", root]).code, 0);
  const once = countHooks(json(join(root, ".claude/settings.json")));
  assert.equal(cli(["install", root]).code, 0);
  const s = json(join(root, ".claude/settings.json"));
  assert.equal(countHooks(s), once, "hook tidak berlipat");
  assert.ok(JSON.stringify(s.hooks).includes("milik-project"));
  assert.ok(s.permissions);
  assert.equal(s.enabledPlugins["erp-agent-kit@erp-agent-kit"], undefined, "sisa plugin dibersihkan");
  const m = json(join(root, ".claude/erp-kit.json"));
  assert.equal(readdirSync(join(root, ".claude/agents")).length, m.agents.length);
  assert.ok(m.skills.includes("erp-start") && m.skills.includes("erp-change"));
  assert.equal(readFileSync(join(root, ".claude/agent-memory/qa-engineer/MEMORY.md"), "utf8"), "- pelajaran tim\n");
  assert.ok(!readFileSync(join(root, ".claude/skills/erp-token-report/SKILL.md"), "utf8").includes("CLAUDE_PLUGIN_ROOT"));
  assert.ok(existsSync(join(root, "docs/erp-agent-kit/CATATAN.md")), "catatan pemakaian disalin");
});

test("uninstall: melepas kit, memori & pengaturan lain tetap", () => {
  const root = project({ ".claude/agent-memory/qa-engineer/MEMORY.md": "- x\n", ".claude/settings.json": JSON.stringify({ permissions: { deny: [] } }) }, { erp: false });
  cli(["install", root]);
  assert.equal(cli(["uninstall", root]).code, 0);
  assert.equal(readdirSync(join(root, ".claude/agents")).length, 0);
  assert.ok(!existsSync(join(root, ".claude/hooks/scripts")));
  assert.ok(!existsSync(join(root, ".claude/erp-kit.json")));
  assert.ok(!existsSync(join(root, "docs/erp-agent-kit/CATATAN.md")), "catatan ikut dilepas");
  assert.ok(existsSync(join(root, ".claude/agent-memory/qa-engineer/MEMORY.md")));
  const s = json(join(root, ".claude/settings.json"));
  assert.ok(s.permissions);
  assert.equal(countHooks(s), 0);
});

test("template: workspace siap pakai dan doctor tanpa masalah wajib", () => {
  const dir = join(mkdtempSync(join(tmpdir(), "erpkit-tpl-")), "erp");
  assert.equal(cli(["template", dir]).code, 0);
  for (const f of ["CLAUDE.md", "MULAI.md", "CATATAN.md", ".claude/erp-workspace.json", ".claude/erp-kit.json", "docs/plans/.gitkeep", ".mcp.json"]) assert.ok(existsSync(join(dir, f)), f);
  const d = cli(["doctor", dir]);
  assert.match(d.out, /Gerbang plan — aktif/);
  assert.equal(d.code, 0, d.out);
});

test("doctor: melaporkan kit yang belum terpasang", () => {
  const root = project({}, { erp: false });
  const d = cli(["doctor", root]);
  assert.match(d.out, /✗ Kit terpasang/);
  assert.equal(d.code, 1);
});

test("struktur plugin: manifest, agent, skill, dan hook valid", () => {
  const plugin = json(join(KIT, ".claude-plugin/plugin.json"));
  assert.equal(plugin.name, "erp-agent-kit");
  const market = json(join(KIT, ".claude-plugin/marketplace.json"));
  assert.ok(market.plugins.some((p) => p.name === plugin.name));
  for (const f of readdirSync(join(KIT, "agents"))) {
    const fm = /^---\n([\s\S]*?)\n---/.exec(readFileSync(join(KIT, "agents", f), "utf8"))?.[1] ?? "";
    for (const key of ["name", "description", "tools", "model", "memory"]) assert.match(fm, new RegExp(`^${key}:`, "m"), `${f}: ${key}`);
    assert.match(fm, new RegExp(`^name: ${f.replace(/\.md$/, "")}$`, "m"), `${f}: name sesuai nama file`);
  }
  for (const d of readdirSync(join(KIT, "skills"))) {
    const fm = /^---\n([\s\S]*?)\n---/.exec(readFileSync(join(KIT, "skills", d, "SKILL.md"), "utf8"))?.[1] ?? "";
    assert.match(fm, new RegExp(`^name: ${d}$`, "m"), `${d}: name`);
    assert.match(fm, /^description: .{20,}/m, `${d}: description`);
  }
  const hooksText = readFileSync(join(KIT, "hooks/hooks.json"), "utf8");
  JSON.parse(hooksText);
  for (const [, s] of hooksText.matchAll(/hooks\/scripts\/([\w.-]+\.mjs)/g)) assert.ok(existsSync(join(KIT, "hooks/scripts", s)), s);
  assert.ok(!existsSync(join(KIT, "bin")), "folder bin/ di root ditolak sinkronisasi plugin organisasi claude.ai");
});
