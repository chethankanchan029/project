const graphResponse = await fetch(new URL("./graph.json", import.meta.url));
if (!graphResponse.ok) {
  throw new Error(`Could not load graph.json (${graphResponse.status})`);
}

const graph = await graphResponse.json();
const nodes = new Map(graph.nodes.map(node => [node.id, node]));
const adjacency = new Map(graph.nodes.map(node => [node.id, []]));
export const graphNodes = graph.nodes;
export const graphLocations = graph.nodes.filter(node => node.name !== null);

for (const edge of graph.edges) {
  const from = nodes.get(edge.from);
  const to = nodes.get(edge.to);
  if (!from || !to) {
    throw new Error(`Graph edge references an unknown node: ${edge.from} -> ${edge.to}`);
  }

  const weight = Math.hypot(to.x - from.x, to.y - from.y);
  adjacency.get(edge.from).push({ id: edge.to, weight });
  adjacency.get(edge.to).push({ id: edge.from, weight });
}

export function findRoute(startId, endId) {
  if (!nodes.has(startId) || !nodes.has(endId)) return null;

  const distances = new Map(graph.nodes.map(node => [node.id, Infinity]));
  const previous = new Map();
  const unvisited = new Set(nodes.keys());
  distances.set(startId, 0);

  while (unvisited.size > 0) {
    let currentId = null;
    let currentDistance = Infinity;

    for (const id of unvisited) {
      const distance = distances.get(id);
      if (distance < currentDistance) {
        currentId = id;
        currentDistance = distance;
      }
    }

    if (currentId === null) break;
    if (currentId === endId) break;
    unvisited.delete(currentId);

    for (const neighbor of adjacency.get(currentId)) {
      if (!unvisited.has(neighbor.id)) continue;
      const candidateDistance = currentDistance + neighbor.weight;
      if (candidateDistance < distances.get(neighbor.id)) {
        distances.set(neighbor.id, candidateDistance);
        previous.set(neighbor.id, currentId);
      }
    }
  }

  if (!Number.isFinite(distances.get(endId))) return null;

  const path = [];
  for (let currentId = endId; currentId !== undefined; currentId = previous.get(currentId)) {
    path.unshift(currentId);
    if (currentId === startId) break;
  }

  if (path[0] !== startId) return null;

  return {
    path,
    coordinates: path.map(id => {
      const { x, y } = nodes.get(id);
      return { x, y };
    }),
    totalPixels: distances.get(endId)
  };
}
