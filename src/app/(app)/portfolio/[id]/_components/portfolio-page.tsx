"use client";
import { PageSkeleton } from "~/components/loading-skeletons";
import { useConfirmation } from "~/components/confirmation-dialog";
import { useEffect, useState } from "react";

import { useRouter } from "next/navigation";
import { ArrowLeft, Copy, Pencil, Pin, Trash2 } from "lucide-react";

import { Button } from "~/components/ui/button";
import { RangePicker } from "~/components/range-picker";
import { MarketPerformance } from "~/components/market-performance";
import {
  examples,
  newPortfolio,
  allocation,
  validAmount,
  portfolioNameError,
  suggestedPortfolioName,
  type Portfolio,
} from "~/lib/demo";

import { Dialog, DialogContent } from "~/components/ui/dialog";
import { PortfolioEditor } from "./portfolio-editor";
import { PortfolioEmptyState } from "~/components/portfolio-empty-state";

import { useDemoPortfolios } from "~/providers/demo-portfolios-provider";
import { AppShell, StorageNotice } from "~/components/app-shell";
import { PortfolioComparisons } from "./portfolio-comparisons";
import { comparisonColors, comparisonRank } from "./comparison-colors";
const panel = "rounded-xl border border-border bg-card p-5 md:p-7";
export default function PortfolioPage({ id }: { id: string }) {
  const store = useDemoPortfolios();
  const router = useRouter();
  if (!store.ready) return <PageSkeleton variant={"portfolio"} />;
  const selected =
    examples().find((p) => p.id === id) ??
    (store.draft?.id === id
      ? store.draft
      : store.portfolios.find((p) => p.id === id));
  if (!selected)
    return (
      <main className="p-10">
        <StorageNotice />
        <h1 className="text-2xl">Portfolio not found</h1>
        <p className="mt-4">
          This portfolio is not available in the active collection.
        </p>
        <Button className="mt-5" onClick={() => router.push("/dashboard")}>
          View portfolios
        </Button>
      </main>
    );
  return <PortfolioContent key={id} initial={selected} />;
}
function PortfolioContent({ initial }: { initial: Portfolio }) {
  const router = useRouter();
  const {
    portfolios,
    setNotice,
    save,
    remove,
    setDraft: persistDraft,
    open,
    cloud,
    busy,
    autosaveStatus,
    flush,
    storageBlocked,
    pin,
    saveError,
    conflict,
    draft: storedDraft,
  } = useDemoPortfolios();
  const { confirm, dialog } = useConfirmation();
  const readOnly = initial.id.startsWith("example-");
  const [draft, updateDraft] = useState(initial);
  useEffect(() => {
    if (storedDraft?.id === initial.id && storedDraft.revision !== undefined)
      updateDraft(storedDraft);
    // Acknowledgements and conflict reloads advance the local revision.
    // Reactive remote changes must not replace unsaved edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storedDraft?.revision, initial.id]);
  const initialNameConflict = portfolios.some(
    (other) =>
      other.id !== initial.id &&
      other.name.trim().toLowerCase() === initial.name.trim().toLowerCase() &&
      !!initial.name.trim(),
  );
  const [nameValidationAttempted, setNameValidationAttempted] = useState(false);
  function setDraft(p: Portfolio) {
    updateDraft(p);
    if (!readOnly) persistDraft(p);
  }
  const [editorOpen, setEditorOpen] = useState(
    !readOnly && (!initial.name.trim() || initialNameConflict),
  );
  const [rejectedName, setRejectedName] = useState<string | null>(null);
  useEffect(() => {
    if (saveError.startsWith("A portfolio with this name")) {
      setRejectedName(draft.name);
      setEditorOpen(true);
    }
    // Capture the submitted name once; typing a replacement must clear its inline error.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saveError]);
  const nameError =
    rejectedName === draft.name &&
    saveError.startsWith("A portfolio with this name")
      ? saveError
      : nameValidationAttempted
        ? portfolioNameError(draft, portfolios)
        : "";
  const suggestedName =
    nameError && draft.name.trim()
      ? suggestedPortfolioName(draft.name, portfolios)
      : undefined;
  const [spy, setSpy] = useState(true);
  const [dollars, setDollars] = useState(false);
  const [comparison, setComparison] = useState<string[]>([]);
  const [result, setResult] = useState<Portfolio | null>(() =>
    allocation(initial.holdings).valid && validAmount(initial.amount)
      ? { ...initial, holdings: initial.holdings.map((h) => ({ ...h })) }
      : null,
  );
  function finishEditing() {
    if (portfolioNameError(draft, portfolios)) {
      setNameValidationAttempted(true);
      return;
    }
    setNameValidationAttempted(false);
    flush?.(draft.id);
    setEditorOpen(false);
  }
  function changeDraft(p: Portfolio) {
    if (p.name !== draft.name) setNameValidationAttempted(false);
    setDraft(p);
    if (!p.holdings.length) {
      setResult(null);
    } else if (allocation(p.holdings).valid && validAmount(p.amount)) {
      setResult({
        ...p,
        holdings: p.holdings.map((holding) => ({ ...holding })),
      });
    }
  }
  const resultsOutdated =
    !!result &&
    !!draft &&
    (result.name !== draft.name ||
      result.amount !== draft.amount ||
      result.range !== draft.range ||
      JSON.stringify(result.holdings) !== JSON.stringify(draft.holdings));
  return (
    <AppShell portfolio>
      {dialog}{" "}
      <>
        <button
          className="text-muted-foreground mb-5 text-sm"
          onClick={() => router.push("/dashboard")}
        >
          <ArrowLeft className="mr-2 inline size-4" />
          All portfolios
        </button>
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-full min-w-0">
            <p className="text-muted-foreground text-xs tracking-[.18em] uppercase">
              {readOnly
                ? "Example"
                : draft.revision === undefined
                  ? "Unsaved draft"
                  : "Account portfolio"}
            </p>
            <h1 className="mt-2 text-3xl break-words">
              {draft.name.trim() || "New portfolio"}
            </h1>
            <p className="text-muted-foreground mt-2 text-sm">
              {draft.holdings.length}{" "}
              {draft.holdings.length === 1 ? "asset" : "assets"} ·{" "}
              {readOnly
                ? "Read-only original"
                : cloud
                  ? draft.revision === undefined
                    ? "Add a name and a valid allocation to save automatically"
                    : "Changes save automatically"
                  : "Temporary draft - sign in to save"}
            </p>
            {readOnly && (
              <p className="text-muted-foreground mt-3 text-sm">
                {draft.holdings
                  .map((h) => `${h.ticker} ${h.weight}%`)
                  .join(" / ")}
                <br />
                Starting amount: ${draft.amount} USD
              </p>
            )}
          </div>
          <div className="flex gap-2">
            {readOnly ? (
              <Button
                onClick={() =>
                  open({
                    ...draft,
                    ...newPortfolio(),
                    holdings: draft.holdings.map((h) => ({ ...h })),
                    amount: draft.amount,
                    range: draft.range,
                    rangeChoice: draft.rangeChoice,
                  })
                }
              >
                Try your own mix
              </Button>
            ) : cloud ? (
              autosaveStatus &&
              autosaveStatus.state !== "saved" && (
                <p
                  role="status"
                  aria-live="polite"
                  className="text-muted-foreground self-center text-sm"
                >
                  {autosaveStatus?.state === "saving" ||
                  autosaveStatus?.state === "waiting"
                    ? "Saving\u2026"
                    : autosaveStatus &&
                        ["invalid", "offline", "error", "conflict"].includes(
                          autosaveStatus.state,
                        )
                      ? ["error", "conflict"].includes(autosaveStatus.state)
                        ? "Changes not saved"
                        : `Changes not saved. ${autosaveStatus.message}`
                      : ""}
                </p>
              )
            ) : (
              <Button
                disabled={
                  busy ||
                  storageBlocked ||
                  conflict ||
                  !draft.name.trim() ||
                  !allocation(draft.holdings).valid ||
                  !validAmount(draft.amount)
                }
                onClick={() => {
                  save(draft);
                }}
              >
                Sign in to save
              </Button>
            )}
          </div>
        </div>
        {nameError && (
          <p role="status" className="mb-4 text-sm text-stone-300">
            {nameError}
            {suggestedName ? ` Try “${suggestedName}”.` : ""} Edit the name
            before saving.
          </p>
        )}
        {!readOnly && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            {draft.revision === undefined && (
              <Button
                variant="outline"
                disabled={busy || autosaveStatus?.state === "saving"}
                onClick={async () => {
                  if (
                    await confirm({
                      title: "Discard this draft?",
                      description:
                        "Your unsaved holdings, weights and settings will be removed. Save the draft to your account if you want to keep it. This cannot be undone.",
                      action: "Discard draft",
                    })
                  ) {
                    persistDraft(null);
                    router.push("/dashboard");
                  }
                }}
              >
                Discard draft
              </Button>
            )}
            <div
              className="flex flex-wrap items-center gap-2"
              aria-label="Portfolio actions"
            >
              {cloud && draft.revision !== undefined && (
                <Button
                  variant="outline"
                  disabled={
                    busy || conflict || !cloud || draft.revision === undefined
                  }
                  onClick={() => {
                    const pinned = !draft.pinned;
                    setDraft({ ...draft, pinned });
                    pin({ ...draft, pinned });
                  }}
                >
                  <Pin className={draft.pinned ? "fill-stone-200" : ""} />
                  {draft.pinned ? "Unpin" : "Pin"}
                </Button>
              )}
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => setEditorOpen(true)}
              >
                <Pencil />
                Edit
              </Button>
              {cloud &&
                (conflict || portfolios.some((p) => p.id === draft.id)) && (
                  <Button
                    variant="outline"
                    disabled={
                      busy ||
                      (!conflict && !portfolios.some((p) => p.id === draft.id))
                    }
                    onClick={() => {
                      const original = conflict
                        ? draft
                        : portfolios.find((p) => p.id === draft.id)!;
                      void open(
                        {
                          ...original,
                          id: crypto.randomUUID(),
                          revision: undefined,
                          pinned: false,
                          updated: Date.now(),
                        },
                        { copyOf: draft.id },
                      );
                      setNotice(
                        "Choose a unique name; the duplicate will save automatically.",
                      );
                    }}
                  >
                    <Copy />
                    Duplicate
                  </Button>
                )}
              {cloud && portfolios.some((p) => p.id === draft.id) && (
                <Button
                  variant="destructive"
                  disabled={busy || !portfolios.some((p) => p.id === draft.id)}
                  onClick={async () => {
                    const original = portfolios.find((p) => p.id === draft.id);
                    if (
                      !original ||
                      !(await confirm({
                        title: "Delete this portfolio?",
                        description: `Delete "${original.name}" from your account? This cannot be undone.`,
                        action: "Delete portfolio",
                        destructive: true,
                      }))
                    )
                      return;
                    void remove(draft);
                  }}
                >
                  <Trash2 />
                  Delete
                </Button>
              )}
            </div>
          </div>
        )}
        <div className="flex flex-col gap-4">
          <Dialog open={!readOnly && editorOpen} onOpenChange={setEditorOpen}>
            <DialogContent className="portfolio-editor-dialog">
              <PortfolioEditor
                portfolio={draft}
                isNew={
                  !portfolios.some((portfolio) => portfolio.id === draft.id)
                }
                nameError={nameError}
                suggestedName={suggestedName}
                onChange={changeDraft}
                onClose={finishEditing}
              />
            </DialogContent>
          </Dialog>
          <section className={`${panel} order-1 min-w-0`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl">Historical performance</h2>
                <p className="text-muted-foreground mt-2 text-xs" role="status">
                  {resultsOutdated
                    ? "Incomplete edits - showing the last valid result"
                    : result
                      ? "Historical simulation · verified data required"
                      : draft.holdings.length
                        ? "Complete your portfolio to see results."
                        : ""}
                </p>
              </div>
            </div>
            <div className="my-5 flex flex-wrap items-center gap-3">
              <Button
                variant="outline"
                aria-pressed={spy}
                onClick={() => setSpy((value) => !value)}
                className={
                  spy
                    ? "!bg-card hover:!bg-muted"
                    : "!bg-background hover:!bg-muted"
                }
              >
                Show SPY
              </Button>
              <Button
                variant="outline"
                aria-pressed={dollars}
                onClick={() => setDollars((value) => !value)}
                className={
                  dollars
                    ? "!bg-card hover:!bg-muted"
                    : "!bg-background hover:!bg-muted"
                }
              >
                Dollar value
              </Button>
              <fieldset disabled={busy} className="w-full sm:w-72">
                <RangePicker
                  alignStart
                  value={draft.range}
                  onChange={(range) => {
                    changeDraft({ ...draft, range, rangeChoice: "explicit" });
                    setResult((previous) =>
                      previous ? { ...previous, range } : null,
                    );
                  }}
                />
              </fieldset>
            </div>
            {result ? (
              <MarketPerformance
                portfolios={[
                  result,
                  ...portfolios.filter(
                    (p) => p.id !== draft.id && comparison.includes(p.id),
                  ),
                ]}
                range={result.range}
                amount={result.amount}
                spy={spy}
                dollars={dollars}
                comparisonColors={Object.fromEntries(
                  portfolios
                    .filter((p) => p.id !== draft.id)
                    .sort(
                      (a, b) =>
                        comparisonRank(a.id) - comparisonRank(b.id) ||
                        a.id.localeCompare(b.id),
                    )
                    .map((p, index) => [
                      p.id,
                      comparisonColors[index % comparisonColors.length]!,
                    ]),
                )}
                candidates={portfolios
                  .filter((p) => p.id !== draft.id)
                  .sort(
                    (a, b) =>
                      comparisonRank(a.id) - comparisonRank(b.id) ||
                      a.id.localeCompare(b.id),
                  )}
                comparisons={(state) => (
                  <PortfolioComparisons
                    portfolios={portfolios}
                    draftId={draft.id}
                    comparison={comparison}
                    setComparison={setComparison}
                    pending={state.pending}
                    failed={state.failed}
                  />
                )}
              />
            ) : !draft.holdings.length ? (
              <PortfolioEmptyState />
            ) : (
              <p className="text-muted-foreground my-10 text-sm">
                Complete the allocation and starting amount to load market
                history.
              </p>
            )}
          </section>
        </div>
      </>
    </AppShell>
  );
}
