// 36 harbor tasks: deliveries, repairs, rescues and tide-timed errands. Every
// task names a giver landmark and a target landmark in different districts, so
// finishing one always means crossing town — and the best crossing changes with
// the tide. Tasks marked tideTimed pay double if finished before the phase ends.

import { LANDMARKS } from './world.js';

const TASK_DEFS = [
  ['Deliver the lantern oil before high tide', 'Lantern Store', 'Great Lighthouse', 420, true],
  ['Carry the bell rope to Bellheight', 'Rope Walk', 'Bell Tower', 260, false],
  ['Fresh catch for the Tea House', 'Fish Market', 'Tea House', 180, true],
  ['Salt sacks to the Customs House', 'Salt Pans', 'Customs House', 210, false],
  ['Charts for the Astronomer Dome', 'Ink and Chart Shop', 'Astronomer Dome', 300, false],
  ['Spice crates to the Sail Loft', 'Spice Arcade', 'Sail Loft', 230, false],
  ['Pearls to the Keeper Cottage', 'Pearl Exchange', 'Keeper Cottage', 340, true],
  ['Bread for the gondoliers', 'Baker Row', 'Grand Canal Station', 150, false],
  ['Glass floats to the Boatwright Yard', 'Glass Blowers', 'Boatwright Yard', 240, false],
  ['Cheese wheel to the Canal Theatre', 'Cheese Vault', 'Canal Theatre', 220, false],
  ['Fog bell clapper, urgently', 'Copper Smithy', 'Fog Bell', 380, true],
  ['Library books to the Mapmaker', 'Old Library', 'Mapmaker Studio', 190, false],
  ['Nets to mend at the Net Loft', 'Harbor Crane', 'Net Loft', 170, false],
  ['Tea for the clock keeper', 'Tea House', 'Clock House', 160, true],
  ['Herbs for the Smokery', 'Herb Terraces', 'Smokery', 175, false],
  ['Mosaic tiles to the bridge crew', 'Mosaic Bridge', 'East Gondola Dock', 250, false],
  ['Signal flags to the mast', 'Lantern Quay Arch', 'Signal Mast', 290, true],
  ['Auction ledger to the hall', 'Auction Steps', 'Saltmarket Hall', 200, false],
  ['Oil for the Water Garden lamps', 'Oil Store', 'Water Garden', 215, false],
  ['A wedding cake, by gondola', 'Baker Row', 'Canal Theatre', 320, true],
  ['Tide gauge readings to the studio', 'Tide Gauge Steps', 'Mapmaker Studio', 270, false],
  ['Gull-proof hats for the lookout', 'Spice Arcade', 'Wreck Lookout', 235, false],
  ['Coins for the fountain wish', 'Pearl Exchange', 'Fountain of Coins', 140, false],
  ['Chapel candles before dusk', 'Lantern Store', 'Chapel of Tides', 205, true],
  ['Windmill flour to Baker Row', 'Windmill', 'Baker Row', 185, false],
  ['Rope for the Harbor Crane', 'Rope Walk', 'Harbor Crane', 195, false],
  ['Charts of the drowned alleys', 'South Gondola Dock', 'Old Library', 310, false],
  ['Smoked fish to Bellheight', 'Smokery', 'Hill Garden', 225, true],
  ['A new sail for the regatta', 'Sail Loft', 'Boatwright Yard', 330, false],
  ['Salt for the cheese vault', 'Salt Pans', 'Cheese Vault', 165, false],
  ['The keeper lost his keys', 'Keeper Cottage', 'Tide Pool', 350, true],
  ['Ink for the auctioneer', 'Ink and Chart Shop', 'Auction Steps', 155, false],
  ['Lanterns for the theatre premiere', 'Lantern Store', 'Canal Theatre', 280, true],
  ['Copper rivets for the crane', 'Copper Smithy', 'Harbor Crane', 240, false],
  ['Pearl diver report to customs', 'Tide Pool', 'Customs House', 295, false],
  ['Light the Great Lighthouse', 'Oil Store', 'Great Lighthouse', 500, true],
];

export function buildTaskBoard() {
  return TASK_DEFS.map(([title, fromName, toName, reward, tideTimed], i) => {
    const from = LANDMARKS.find((l) => l.name === fromName);
    const to = LANDMARKS.find((l) => l.name === toName);
    return {
      id: i, title, from, to, reward, tideTimed,
      state: 'available', // available | active | carrying | done
      acceptedAtPhase: null,
    };
  });
}

export function taskBannerText(task, tide) {
  if (!task) return 'Pick a task at the Saltmarket task board (E)';
  const verb = task.state === 'carrying' ? 'DELIVER TO' : 'COLLECT AT';
  const place = task.state === 'carrying' ? task.to.name : task.from.name;
  const clock = task.tideTimed ? ` · before ${tide.nextPhase.name} ${tide.countdownText()}` : '';
  return `${task.title.toUpperCase()} — ${verb} ${place.toUpperCase()}${clock}`;
}

// Interact with the active task: collect at the giver, deliver at the target.
// Returns an event the main loop turns into score, sound and a toast.
export function interactWithTask(task, player, tide) {
  if (!task) return null;
  const near = (lm) => Math.abs(player.x - (lm.x + 0.5)) + Math.abs(player.y - (lm.y + 0.5)) < 2.2;
  if (task.state === 'active' && near(task.from)) {
    task.state = 'carrying';
    return { type: 'collected', text: `Collected at ${task.from.name}. Now: ${task.to.name}.` };
  }
  if (task.state === 'carrying' && near(task.to)) {
    task.state = 'done';
    const bonus = task.tideTimed && task.acceptedAtPhase === tide.phaseIndex ? task.reward : 0;
    return {
      type: 'delivered', reward: task.reward + bonus,
      text: bonus ? `Delivered in time! +${task.reward + bonus} (tide bonus doubled it)`
        : `Delivered to ${task.to.name}. +${task.reward}`,
    };
  }
  return null;
}

export function taskCounts(tasks) {
  return {
    done: tasks.filter((t) => t.state === 'done').length,
    total: tasks.length,
    available: tasks.filter((t) => t.state === 'available').length,
  };
}

// The next sensible task to offer on the board: tide-timed first while their
// phase still has time, then the best reward nearby.
export function suggestedTasks(tasks, player, tide, count = 5) {
  return tasks.filter((t) => t.state === 'available')
    .sort((a, b) => {
      const da = Math.abs(a.from.x - player.x) + Math.abs(a.from.y - player.y);
      const db = Math.abs(b.from.x - player.x) + Math.abs(b.from.y - player.y);
      return (b.tideTimed - a.tideTimed) || (da - db);
    }).slice(0, count);
}
