import type {
  ArchiveReason,
  BodyMarks,
  DollFit,
  FabricType,
  Fit,
  ItemColor,
  ItemMaterial,
  ItemStatus,
  ItemTags,
  ItemType,
  Length,
  Material,
  OccasionCode,
  Pattern,
  Rise,
  Season,
  Slot,
  Style,
  Visibility,
} from '@closet/core';
import type { InfiniteData } from '@tanstack/react-query';
import type { Page } from '../../shared/api/api.interfaces';
import type { CutoutProgressState } from '../../shared/photo/photo.interfaces';

/** The part of an item the screens read. The API answers with every column. */
export interface Item {
  id: string;
  name: string | null;
  slot: Slot;
  type: ItemType;
  visibility: Visibility;
  status: ItemStatus;
  /** When it left the wardrobe, as the API writes a moment. Null unless archived. */
  archivedAt: string | null;
  archivedReason: ArchiveReason | null;
  /** Short-lived, and carries its own authorisation. Null when there is no photo. */
  photoUrl: string | null;
  /** The same for the item cut out of its background. Null where it was not. */
  cutoutUrl: string | null;
  colors: ItemColor[] | null;
  pattern: Pattern | null;
  fabricType: FabricType | null;
  materials: ItemMaterial[] | null;
  fit: Fit | null;
  length: Length | null;
  rise: Rise | null;
  seasons: Season[];
  warmth: number | null;
  formality: number | null;
  styles: Style[];
  occasions: OccasionCode[];
  avoidOccasions: OccasionCode[];
  brand: string | null;
  size: string | null;
  /** A decimal, which JSON carries as a string so that no cent is lost on the way. */
  price: string | null;
  currency: string;
  notes: string | null;
  /** How many days it was recorded as worn, and the last moment it was; null for never. */
  wearCount: number;
  lastWornAt: string | null;
  /** Where its owner fitted it on the doll by hand; null for auto-fit. */
  dollFit: DollFit | null;
  /** Where its body starts and ends across its cut-out; null when not marked. */
  bodyMarks: BodyMarks | null;
}

/** One line of a composition as the form holds it, before it is a number. */
export interface MaterialRow {
  /** Only for React's `key`: two rows can name the same material while being edited. */
  id: number;
  material: Material | '';
  percent: string;
}

/** The tags chosen from one vocabulary, each by the codes it takes. */
export interface ChoiceCodes {
  pattern: Pattern;
  fabricType: FabricType;
  fit: Fit;
  length: Length;
  rise: Rise;
}

/** The tags that hold several codes of one vocabulary, each by the codes it takes. */
export interface ChecklistCodes {
  seasons: Season;
  styles: Style;
  occasions: OccasionCode;
  avoidOccasions: OccasionCode;
}

/** A chosen code or nothing, for every tag in `ChoiceCodes`. */
export type ChoiceDraft = { [Field in keyof ChoiceCodes]: ChoiceCodes[Field] | '' };

/** The ticked codes, for every tag in `ChecklistCodes`. */
export type ChecklistDraft = { [Field in keyof ChecklistCodes]: ChecklistCodes[Field][] };

/**
 * Every tag but slot, type and name, as the form holds them: an empty string or an empty
 * list for "not said", so that every control is controlled from the start.
 */
export interface TagDraft extends ChoiceDraft, ChecklistDraft {
  colors: ItemColor[];
  warmth: number | null;
  formality: number | null;
  materials: MaterialRow[];
  brand: string;
  size: string;
  price: string;
  notes: string;
}

/** The tags that were filled in, as `POST /items` takes them. Nothing else is sent. */
export type FilledTags = Partial<Omit<ItemTags, 'slot' | 'type' | 'name'>> & {
  brand?: string;
  size?: string;
  price?: number;
  notes?: string;
};

export interface TagFormProps {
  draft: TagDraft;
  onChange: (draft: TagDraft) => void;
}

/** A `<select>` of one vocabulary, where nothing chosen is a choice too. */
export interface ChoiceProps<Code extends string> {
  label: string;
  codes: readonly Code[];
  labels: Record<Code, string>;
  value: Code | '';
  onChange: (value: Code | '') => void;
}

/** Checkboxes for a tag that holds several codes at once. */
export interface ChecklistProps<Code extends string> {
  label: string;
  codes: readonly Code[];
  labels: Record<Code, string>;
  value: Code[];
  onChange: (value: Code[]) => void;
}

/** What the form does with its draft: the whole of it, changed. */
export type DraftChange = (draft: TagDraft) => void;

/**
 * One `<select>` of the tag form. Made by `choiceOf`, which checks that the codes are the
 * field's own, so that the form can draw every one from a list.
 */
export interface ChoiceEntry {
  field: keyof ChoiceCodes;
  props: (draft: TagDraft, onChange: DraftChange) => ChoiceProps<string>;
}

/** One group of checkboxes of the tag form, made by `checklistOf` for the same reason. */
export interface ChecklistEntry {
  field: keyof ChecklistCodes;
  props: (draft: TagDraft, onChange: DraftChange) => ChecklistProps<string>;
  /** The label of a button that ticks every code, where the form offers one. */
  everything: string | null;
}

/** The 1–5 scale as radio buttons, with a way back to "not said". */
export interface ScaleProps {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
}

export interface MaterialRowsProps {
  rows: MaterialRow[];
  onChange: (rows: MaterialRow[]) => void;
}

/** One line on the card, left out altogether where the item has nothing to say. */
export interface TagLineProps {
  label: string;
  value: string;
}

/** What the new item form's inputs say. The form's `name`s are these. */
export interface NewItemFields {
  slot: Slot;
  type: ItemType;
  name: string;
}

/** A new item as it goes to the API: what was said, the images made, and its tags. */
export interface NewItem extends NewItemFields {
  original: Blob;
  /** Null where the background was not cut out, or the person kept the original. */
  cutout: Blob | null;
  tags: FilledTags;
}

/**
 * Where the chosen photograph has got to. One state at a time, so that a screen cannot
 * show a cut-out still being made beside the message that it failed.
 */
export type PhotoState =
  | { step: 'none' }
  | { step: 'unreadable' }
  | { step: 'reading' }
  | { step: 'cutting'; original: Blob }
  | {
      step: 'ready';
      original: Blob;
      cutout: Blob | null;
      /**
       * Why no cut-out was attempted, which is not a failure: the deployment switched it
       * off, or this browser could not finish one before. Null when one was attempted.
       */
      skipped: 'switched-off' | 'unfit' | null;
      /** What a cut-out that was attempted and failed said, or null. */
      failure: string | null;
    };

export interface PhotoStepProps {
  photo: PhotoState;
  /** False while the screen cannot yet say whether a photograph will be cut out. */
  choosable: boolean;
  /** Whether the cut-out is what will be kept, when there is one. */
  useCutout: boolean;
  onChoose: (file: File) => void;
  onUseCutout: (use: boolean) => void;
  /** Forgets that this device could not cut out, and asks for the photograph again. */
  onTryCutout: () => void;
  /** Turns the photograph, and its cut-out, a quarter clockwise. */
  onTurn: () => void;
  /** True while a turn is being drawn. */
  turning: boolean;
  /** How far the cut-out has got, while it is being made. */
  progress: CutoutProgressState;
}

export interface CutoutProgressBarProps {
  progress: CutoutProgressState;
}

export interface RecutPhotoProps {
  item: Item;
}

export interface ItemColorsProps {
  item: Item;
}

export interface ColorEditorProps {
  colors: readonly ItemColor[];
  /** The whole list as it is after the person's change. */
  onChange: (colors: ItemColor[]) => void;
}

export interface PreviewProps {
  image: Blob;
  alt: string;
}

/** A preview once read, with the blob it was read from. */
export interface ShownPreview {
  image: Blob;
  url: string;
}

/** Where `POST /items/upload-url` says a file goes. */
export interface UploadTarget {
  key: string;
  url: string;
}

/** One narrowing of the wardrobe: a slot, the archive, both or neither. */
export interface WardrobeFilter {
  slot: Slot | undefined;
  /** Only `archived` is ever asked for by name; no status means what is still worn. */
  status: 'archived' | undefined;
}

export interface ItemQuery extends WardrobeFilter {
  cursor?: string | undefined;
}

export interface FriendItemQuery {
  username: string;
  cursor?: string | undefined;
}

export interface ItemTileProps {
  item: Item;
}

/** A wardrobe list as the cache holds it: the pages so far, and the cursor behind each. */
export type ItemPages = InfiniteData<Page<Item>, string | undefined>;

export interface ItemSheetProps {
  item: Item;
}

export interface FitEditorProps {
  /** The item being fitted; its stored fit is where the draft starts. */
  item: Item;
}

/** What the fitting screen saves: the item's fit and the marks of its body. */
export interface Fitting {
  dollFit: DollFit | null;
  bodyMarks: BodyMarks | null;
}

export interface BodyMarksProps {
  /** The item's cut-out, drawn with a line at each mark. */
  src: string;
  alt: string;
  marks: BodyMarks | null;
  onChange: (marks: BodyMarks | null) => void;
}

/** Where a pointer was when it last moved the item, in the page's pixels. */
export interface DragPoint {
  x: number;
  y: number;
}

export interface SharingSwitchProps {
  item: Item;
}

export interface ArchiveFormProps {
  id: string;
}

export interface ArchivedNoteProps {
  item: Item;
}

/** Empty until a reason is chosen, which is what the form refuses. */
export interface ArchiveFields {
  reason: ArchiveReason | '';
}
