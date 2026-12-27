export type SpecialRole = "Peter" | "John";
export type Role = "Pharisee" | "Disciple" | SpecialRole;

export function roleName(role: Role) {
  if (role === "Peter") return "Peter · Investigator";
  if (role === "John") return "John · Medic";
  return role;
}

export const minSeats = 6;
export const maxSeats = 12;

export function roster(players: number) {
  if (!Number.isInteger(players) || players < minSeats || players > maxSeats) {
    throw new RangeError("Invalid player count");
  }
  const pharisees = players < 8 ? 1 : players < 12 ? 2 : 3;
  return { pharisees, disciples: players - pharisees };
}

export function deal(players: number, specials: readonly SpecialRole[] = []): readonly Role[] {
  const { pharisees } = roster(players);
  const roles: Role[] = Array.from({ length: players }, (_, i) => i < pharisees ? "Pharisee" : "Disciple");
  // A special role replaces one ordinary Disciple, never a Pharisee.
  [...new Set(specials)].forEach((role, index) => { roles[pharisees + index] = role; });
  for (let i = roles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [roles[i], roles[j]] = [roles[j]!, roles[i]!];
  }
  return roles;
}

export function ability(role: Role, players: number) {
  if (role === "Peter") return "You’re a Disciple. Each night, point to one other player. The host will signal whether they’re a Pharisee.";
  if (role === "John") return "You’re a Disciple. Each night, point to one other player to protect them. You may choose the same player again.";
  if (role === "Disciple") return "Discuss and vote to find the Pharisees.";
  return roster(players).pharisees === 1
    ? "At night, choose a target on your own."
    : "At night, choose a target with the other Pharisees.";
}
