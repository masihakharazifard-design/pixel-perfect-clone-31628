// Oefenomgeving voor het testaccount (schilder@maasmond.nl) in de echte app.
// De rol komt gewoon uit de database; alleen de gegevens zijn voorbeeldgegevens die in deze browser blijven.
// Er gaat niets naar de echte planning en er worden geen e-mails verstuurd.
let oefen = false;
const luisteraars = new Set<() => void>();

export const isOefenModus = () => oefen;

export function zetOefenModus(aan: boolean): void {
  if (oefen === aan) return;
  oefen = aan;
  luisteraars.forEach((f) => f());
}

export function bijOefenWissel(f: () => void): () => void {
  luisteraars.add(f);
  return () => luisteraars.delete(f);
}
