import { fetchProject } from "/Users/gwill/Developer/lintel/app/src/lib/chain";
(async () => { const p = await fetchProject("9Vuq1VgFBbmNCcEz3NgdqXmzTwxUFWfezi3bPvhVeQgF"); console.log(p.currentStage, p.vault, JSON.stringify(p.stages[2])); })();
