import type { GuideCoachNote } from "@/hooks/pages/neo/use-recon-onboarding";
import type { NeoStepBy } from "@/types/pages/neo/skills";

/**
 * Neo — the in-app agent.
 *
 * These are the contracts between the agent runtime and the panel that draws
 * it. They are shaped as the stream a real agent backend would send: a run
 * emits steps, questions and cards, and waits on the user where a card or a
 * question needs an answer. The prototype's scripted runtime produces exactly
 * these, so swapping it for a model changes where the events come from, not
 * what they are.
 *
 * DEV: POST /api/neo/runs streams `NeoEvent`s (SSE); the user's answers go
 * back on POST /api/neo/runs/:id/replies. camelCase here, as everywhere.
 */

/**
 * How much a tool call can change, which decides how much Neo asks.
 *
 * - read     — answers and lists. No confirmation.
 * - draft    — creates or edits work that is not yet approved. Previewed,
 *              applied on one key, undoable.
 * - commit   — approval, and anything that syncs to Tally. Neo never does this
 *              on its own; the user's keypress is the approval.
 * - external — anything that leaves the company: messages to vendors or
 *              customers. Shown verbatim, sent only on the user's say-so.
 */
export type NeoRisk = "read" | "draft" | "commit" | "external";

/** A record the agent is pointing at — a citation, or a place to go. */
export type NeoRef = {
  label: string;
  /** Open it in this client: the company is switched first. */
  company?: string;
  href?: string;
  itemId?: string;
  /** "open" goes to the record; "inbox" shows its row in the queue. */
  target?: "open" | "inbox";
};

export type NeoStepStatus = "running" | "done" | "failed";

export type NeoStep = {
  id: string;
  label: string;
  status: NeoStepStatus;
  cite?: NeoRef;
  /** The skill or tool that did the step (types/pages/neo/skills.ts). */
  by?: NeoStepBy;
  /**
   * A line of Neo's reasoning rather than a tool call: written, never
   * running (21 Oct 2026).
   */
  kind?: "thought";
  /** The journey step (1–8) it belongs to, for the reasoning's headings. */
  stage?: number;
  /** Epoch ms the step started and landed, for "Worked for 1.4s". */
  startedAt?: number;
  endedAt?: number;
};

export type NeoOption = {
  id: string;
  label: string;
  hint?: string;
};

/**
 * One question on a decision sheet (20 Oct 2026). Neo works out everything
 * it needs before asking, pre-picks its recommendation, and folds the ones
 * the books already settle; the person confirms the lot with one click.
 */
export type NeoDecisionItem = {
  id: string;
  /** The question's tab, a word or two: "LLP transfer", "Swiggy ₹10". */
  header?: string;
  /** One line: what Neo needs to know. */
  question: string;
  /** Why it's asking, folded under the question. */
  why?: string;
  /** Recommended first. */
  options: NeoOption[];
  /** The answer Neo recommends; the sheet opens on it. */
  recommended: string;
  /** The current answer; starts as `recommended`. */
  pick: string;
  /**
   * Set when the books settle it ("Collections tie on every day"): the
   * question folds under "Settled from your books" and opens on Change.
   */
  settled?: string;
  /** Shown only while another item's pick is one of these: "Which Drive folder?" waits for Drive. */
  when?: { id: string; in: string[] };
  /**
   * "Something else": an answer in your own words. The task gets `fallback`
   * as the pick (suspense, carry) and the words as a note.
   */
  other?: { fallback: string; placeholder?: string };
  /** Your words, when you answered "Something else". */
  note?: string;
};

export type NeoAsk = {
  question: string;
  options: NeoOption[];
  /** Answered in words: the field's placeholder. Options become fills. */
  input?: { placeholder: string };
  /** The option picked, once answered. The question stays on screen. */
  answer?: string;
};

export type NeoVoucherLine = {
  ledger: string;
  side: "Dr" | "Cr";
  amount: number;
  /** Chosen by Neo rather than read off the source. Highlighted. */
  inferred?: boolean;
};

export type NeoTone = "neutral" | "positive" | "notice" | "negative";

export type NeoCard =
  | {
      /**
       * Three-way reconciliation (AiA 2.0 PRD). The card reads the
       * configuration or the run live from the recon store.
       */
      kind: "recon";
      company: string;
      runId?: string;
      /** Configuration (US-01), sources (US-02/03), results (US-04–06),
       * review (US-07). */
      view: "config" | "sources" | "results" | "review";
    }
  | {
      /**
       * The reconciliation report as an Excel file (21 Oct 2026): it
       * replaces the result document. One card per version; an older one
       * says it was superseded.
       */
      kind: "recon-report";
      company: string;
      runId: string;
      version: number;
    }
  | {
      /** The guided first run's opening choice: sample data or your own. */
      kind: "guide-choice";
    }
  | {
      /** The guided first run, waiting for your files. */
      kind: "guide-upload";
    }
  | {
      /** The Sales module's invoices, as a document beside the chat. */
      kind: "sales-entries";
    }
  | {
      /** A file Neo made, as a tile in the chat; opens read-only beside it. */
      kind: "file-tile";
      name: string;
      size: number;
    }
  | {
      /**
       * Neo waiting on your own files: the prompt box becomes a drop card
       * with one slot per source. `files` fills as they are added.
       */
      kind: "sources-upload";
      slots: {
        id: string;
        label: string;
        /** What goes here, in the accountant's words. */
        hint?: string;
        /** Several files fill it (the payout reports of every channel). */
        multi?: boolean;
        /** Already supplied by a connector; a file here replaces it. */
        connected?: string;
      }[];
      /** The run the files are for, shown on the card. */
      context?: { client: string; period: string; from: string; to: string };
      files: NeoUploadFile[];
      /** The request that asked for them, shown above the files once added. */
      prompt?: string;
      /** What "Use the sample" puts in the chat: the sample's files, read. */
      sample?: NeoUploadFile[];
      /** "Something else": anything Neo should know about these files. */
      note?: string;
    }
  | {
      /** The Bank Reconciliation artifact: opens the workspace in the side panel. */
      kind: "bank-ws";
      runId: string;
    }
  | {
      /**
       * The match results of the Bank reconciliation, in the chat: a flow
       * diagram or a table, each group opening beside the chat. Reads the run.
       */
      kind: "bank-match";
    }
  | {
      /**
       * A question Neo asks once the matches are approved: create the entries,
       * then sync them to Tally. Carries its own buttons.
       */
      kind: "bank-stage";
      stage: "create" | "sync";
    }
  | {
      /**
       * The Review Table artifact: every bank line, as a sheet in the side
       * panel, under the recon summary.
       */
      kind: "bank-review";
      /** Settle exact matches and policy-drafted entries together, in one click. */
      quick?: boolean;
      /** The closing summary: the same table, without the approve buttons. */
      summary?: boolean;
      /** One tile that opens the Review Table (Needs Review / All Transactions) beside the chat. */
      table?: boolean;
    }
  | {
      /**
       * Tally rows that can't be read, as one short decision: upload a
       * corrected export, or run with the rows that are readable. The card
       * carries its own upload button, so the file picker opens on the tap.
       */
      kind: "source-fix";
      account: string;
      /** The Tally export the rows are in. */
      file: string;
      rows: { line: number; ref: string; issue: string }[];
      state: "ask" | "failed" | "checking" | "retried" | "fixed" | "partial";
      /** The file last tried. */
      attempt?: string;
    }
  | {
      /**
       * What a chat upload became in Voucher Desk (the Inbox): a short
       * summary and one chip that opens the desk in the side panel, filtered
       * to exactly these documents.
       */
      kind: "voucher-desk";
      batchId: string;
      state: "processing" | "ready" | "failed";
      /** Snapshot of what was uploaded, taken when it was processed. */
      files: {
        id: string;
        name: string;
        type: string;
        party: string;
        amount: number;
      }[];
      /** Why it failed, when it did. */
      error?: string;
      /**
       * A spreadsheet of sales invoices: the chip opens the Sales module's own
       * upload preview for this import batch, not the Inbox list.
       */
      sales?: { importBatchId: string; rows: number; attention: number };
      /**
       * A bank statement read in bank reconciliation: the chip opens its
       * transactions in the Banking module's table.
       */
      statement?: { file: string; lines: number; source?: "ws" };
    }
  | {
      /** Bank reconciliation: what Neo found, in three groups. */
      kind: "bank-summary";
      ledger: string;
      period: string;
      total: number;
      matched: { n: number; amount: number };
      check: { n: number; amount: number };
      fresh: { n: number; amount: number };
      /** Vouchers in Tally the statement doesn't show yet. */
      inTallyOnly: { n: number; amount: number };
    }
  | {
      /** The exact matches together, for one approval. Reads the live run. */
      kind: "bank-exact";
      lineIds: string[];
      /** A group Neo set aside for one decision, instead of the exact matches. */
      heading?: string;
      body?: string;
      /** Show how each line was matched. */
      reasons?: boolean;
    }
  | {
      /**
       * One statement line and its voucher(s), or the new voucher drafted
       * for it. Reads the live run; "Review and edit" opens the side panel.
       */
      kind: "bank-line";
      lineId: string;
      n: number;
      of: number;
    }
  | {
      /** Before sync: reconciled and pending counts, and the two balances. */
      kind: "bank-final";
    }
  | {
      /** The sync, before and after: what will be sent, and its status. */
      kind: "bank-sync";
    }
  | {
      kind: "decisions";
      /** What the answers are for: "Before I draft September". */
      title: string;
      items: NeoDecisionItem[];
    };

/** How Neo marks a row in the lists while a run is working on it. */
export type NeoPresenceState = "working" | "done" | "held";

export type NeoAction = {
  id: string;
  label: string;
  primary?: boolean;
  risk?: NeoRisk;
};

/** A file sent with a request; `docId` when the prototype can read it. */
export type NeoAttachment = { name: string; size?: number; docId?: string };

export type NeoMessage = {
  id: string;
  role: "user" | "neo";
  /**
   * On a reasoning block: the journey step (1–8) Neo is on, which names
   * the block while it works.
   */
  phase?: number;
  /** On a reasoning block: the sources it is reading, as chips. */
  sources?: string[];
  /**
   * On an answer that follows Neo's reasoning: "Answering" while it
   * streams, then how long the request took, in ms.
   */
  timing?: { ms?: number };
  /** Files the user sent with this message. */
  attachments?: NeoAttachment[];
  runId?: string;
  /**
   * The bill this message is about, when it was asked from that bill's
   * subtask in a batch chat. Neo's replies inherit it from their run
   * (`scopeOf` in the runtime). Unset = the chat itself.
   */
  scope?: string;
  text?: string;
  steps?: NeoStep[];
  ask?: NeoAsk;
  card?: NeoCard;
  actions?: NeoAction[];
  /** The action taken on this card, once decided. Locks its buttons. */
  chosen?: string;
  links?: NeoRef[];
  /** Prompts offered as one-tap follow-ups; picking one sends it. */
  suggestions?: string[];
  /**
   * The run ended here because it was stopped: why, and how many records it
   * had already changed. Continue is offered only when that is none.
   */
  stopped?: { reason: string; touched: number; company: string };
  /** Neo is still writing this text; the reader shows it arriving. */
  streaming?: boolean;
  /** The person's rating of this answer, and what they said was wrong. */
  feedback?: { value: "up" | "down"; note?: string };
  /**
   * A user message that has been edited or retried keeps every version of
   * itself with the conversation that followed it; `version` is the one on
   * screen. The live version's `after` is the messages below it, not this.
   */
  versions?: NeoVersion[];
  version?: number;
};

/** One version of a user turn: what was asked and what followed. */
export type NeoVersion = {
  text: string;
  attachments?: NeoAttachment[];
  after: NeoMessage[];
};

export type NeoRunStatus =
  | "running"
  | "needs-you"
  | "done"
  | "partial"
  | "waiting"
  | "failed"
  | "stopped"
  | "undone";

export type NeoRun = {
  id: string;
  context: NeoContext;
  title: string;
  status: NeoRunStatus;
  startedAt: string;
  /** Records this run created or changed, for Undo and for the Runs tab. */
  touched: string[];
  summary?: string;
  undoable: boolean;
};

/** What "this" means when the user types it. */
export type NeoContext = {
  company?: string;
  /** The record open on screen. */
  itemId?: string;
  /** Rows ticked in a list. */
  selectedIds: string[];
  /** Which register is on screen, if any. */
  module?: "AP" | "AR" | "JV";
};

/**
 * The runtime's side of a task: what a scripted task (or, later, the model's
 * tool calls) can do to the conversation.
 */
export type NeoTaskApi = {
  outcome: (status: "done" | "partial" | "waiting" | "needs-you") => void;
  runId: string;
  prompt: string;
  /** Files sent with the request. */
  attachments: NeoAttachment[];
  context: NeoContext;
  signal: AbortSignal;
  focus: (itemId: string) => void;
  say: (text: string, links?: NeoRef[]) => Promise<void>;
  /**
   * Move to a journey step (1–8): the reasoning block takes its name.
   * Nothing is drawn in the thread for it.
   */
  stage: (n: number) => void;
  /**
   * One line of reasoning: what Neo is reading, noticing or deciding. It
   * goes in the reasoning block, not the answer.
   */
  think: (text: string) => Promise<void>;
  /** The sources the reasoning is reading, shown as chips under its name. */
  sources: (names: string[]) => void;
  /**
   * The guided first run's annotation for this moment, pinned to a part of
   * the screen; on the guided run only. Not a message: it isn't Neo talking.
   */
  coach: (step: number, note: Omit<GuideCoachNote, "step">) => Promise<void>;
  /** Offer follow-up requests as one-tap chips once the run is done. */
  suggest: (prompts: string[]) => void;
  /**
   * A question answered in words, not picked: an amount, a phone number.
   * `parse` turns the reply into the value, or undefined to ask again with
   * `retry`. `options` are one-tap fills. The prompt box answers it too.
   */
  askText: (
    question: string,
    opts: {
      placeholder: string;
      options?: NeoOption[];
      parse?: (text: string) => string | undefined;
      retry?: string;
    }
  ) => Promise<string>;
  step: (
    label: string,
    cite?: NeoRef,
    by?: NeoStepBy
  ) => Promise<(label?: string) => void>;
  fail: (label: string) => void;
  ask: (question: string, options: NeoOption[]) => Promise<string>;
  card: (card: NeoCard, actions: NeoAction[]) => Promise<string>;
  /** Show a card that doesn't wait on the user; returns its updater. */
  show: (card: NeoCard, opts?: { open?: boolean }) => (card: NeoCard) => void;
  /** Replace the last card in place — a preview that becomes a result. */
  updateCard: (card: NeoCard, actions?: NeoAction[]) => void;
  touch: (ids: string[]) => void;
  onUndo: (undo: () => { reversed: string[]; skipped: string[] }) => void;
  /** Hand off to another task, as if the user had asked for it. */
  chain: (prompt: string) => Promise<void>;
  wait: (ms: number) => Promise<void>;
  /** Wait here while the user has the run paused. */
  checkpoint: () => Promise<void>;
  /** Mark rows in the on-screen lists; null clears a row. */
  presence: (ids: string[], state: NeoPresenceState | null) => void;
  /** The one-line status the workspace strip shows while a run is live. */
  status: (
    text: string | null,
    progress?: { done: number; total: number }
  ) => void;
  navigate: (path: string) => Promise<void>;
};

export type NeoTask = {
  id: string;
  title: string;
  /** Whether this task answers the prompt, and how strongly. 0 is no. */
  match: (
    prompt: string,
    context: NeoContext,
    attachments?: NeoAttachment[]
  ) => number;
  run: (api: NeoTaskApi) => Promise<string | void>;
};

/**
 * One conversation in Neo's Recent chats. The page and the docked panel show
 * the same current chat; New chat files it here.
 *
 * DEV: GET /api/neo/chats (titles), GET /api/neo/chats/:id (messages).
 */
export type NeoChat = {
  id: string;
  /** The company it was asked in; Neo lists only the top bar's company's. */
  company: string;
  title: string;
  updatedAt: string;
  messages: NeoMessage[];
  starred?: boolean;
  /** Renamed by the person: the automatic title never overwrites it. */
  named?: boolean;
};

/** A file on the upload card, with what Neo understood from it. */
export type NeoUploadFile = {
  /** The slot it sits in: sales, gateway or bank. */
  slot: string;
  name: string;
  size: number;
  /** Absent on a card saved before files were read. */
  state?: "reading" | "ready" | "error";
  /** "HDFC ·0418 · Bank statement" */
  label?: string;
  channel?: string;
  range?: string;
  rows?: number;
  confidence?: number;
  fromContent?: boolean;
  /** Stops the file being used. */
  problem?: string;
  /** Allows the file, but worth a look. */
  warning?: string;
  /** The person moved it to another slot. */
  moved?: boolean;
};
