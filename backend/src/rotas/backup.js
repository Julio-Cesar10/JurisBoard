import { Router } from "express";

export function rotasBackup(s) {
  const r = Router();
  r.get("/", async (req, res) => {
    res
      .type("application/json")
      .attachment(`jurisboard-backup-${new Date().toISOString().slice(0, 10)}.json`)
      .send(await s.backup.exportar(req.usuario));
  });
  r.post("/", async (req, res) => {
    await s.backup.importar(req.usuario, req.body);
    res.status(204).end();
  });
  return r;
}
