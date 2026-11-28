import "dotenv/config";
import { askModel } from "../app/api/evidence-check";
const B = "https://hhlmolqfuqplgfhfeydw.supabase.co/storage/v1/object/public/evidence/probe/";
const cases: [string, string, string[], string[]][] = [
  ["Foundation", "Footings and ground-floor slab cast", [], ["stage-foundation.jpg"]],
  ["Walls to lintel level", "Block walls raised to window-top height with the lintel band cast", [], ["stage-blockwork.jpg"]],
  ["Roofing", "Roof trusses up and roofing sheets fixed", ["stage-blockwork.jpg"], ["stage-roof.jpg"]],
  ["Roofing", "Roof trusses up and roofing sheets fixed", ["stage-blockwork.jpg"], ["other-site.jpg"]],
  ["Finishing", "Plaster, doors, windows, wiring and plumbing done", ["stage-roof.jpg"], ["stage-walls.jpg"]],
];
(async () => {
  for (const [n, d, ref, fresh] of cases) {
    const r = await askModel(n, d, ref.map((f) => B + f), fresh.map((f) => B + f));
    console.log(`${n} ${fresh} vs ${ref}: site=${r.same_site} done=${r.stage_done} prog=${r.new_progress} staged=${r.looks_staged} | ${r.summary}`);
  }
})();
