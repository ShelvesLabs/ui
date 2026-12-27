// Every public value of the package with live states and uses to copy, family by family, in the
// order a reader meets them. Kept beside the source and out of the published package.
import { cardLayer } from "./card-layer";
import { charts } from "./charts";
import { choice } from "./choice";
import { code } from "./code";
import { controls } from "./controls";
import { conversations } from "./conversations";
import { dialogs } from "./dialogs";
import { disclosure } from "./disclosure";
import { feedback } from "./feedback";
import { focus } from "./focus";
import { gallery } from "./gallery";
import { inputs } from "./inputs";
import { items } from "./items";
import { game } from "./game";
import { layout } from "./layout";
import { media } from "./media";
import { ornaments } from "./ornaments";
import { page } from "./page";
import { people } from "./people";
import { pickers } from "./pickers";
import { slides } from "./slides";
import { tableFamily } from "./table";
import { text } from "./text";
import type { GalleryFamily } from "./types";
import { utilities } from "./utilities";

export type * from "./types";

export const FAMILIES: GalleryFamily[] = [
  focus,
  dialogs,
  choice,
  controls,
  page,
  cardLayer,
  ornaments,
  feedback,
  charts,
  layout,
  media,
  items,
  game,
  people,
  conversations,
  text,
  pickers,
  code,
  slides,
  inputs,
  tableFamily,
  gallery,
  disclosure,
  utilities,
];
