"use client";

import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import {
  CheckCircle2,
  GitMerge,
  Gem,
  Lightbulb,
  PencilLine,
  Plus,
  Store,
  Trash2,
  X,
} from "lucide-react";
import { ApexDataTable } from "@/components/apex/layout/ApexDataTable";
import { ApexFilterCombobox } from "@/components/apex/layout/ApexFilterCombobox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  approveCrystalProposal,
  createCrystalNames,
  deleteCrystalName,
  mergeCrystalProposal,
  saveCrystalName,
  type CrystalNameRow,
  type CrystalProposalRow,
} from "@/lib/apex/actions";

type Props = {
  names: CrystalNameRow[];
  proposals: CrystalProposalRow[];
  onChanged: () => void;
};

type EditorState = { id?: number; name: string; extra: string[] };

const PRIMARY_BUTTON =
  "h-10 shrink-0 cursor-pointer gap-2 self-start rounded-xl px-5 text-sm font-semibold shadow-[0_12px_28px_-16px_oklch(0.55_0.1_195/0.7)] ring-1 ring-[oklch(0.72_0.08_85/0.32)] transition-all duration-200 hover:brightness-110";

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

function ProposalRow({
  proposal,
  names,
  onChanged,
}: {
  proposal: CrystalProposalRow;
  names: CrystalNameRow[];
  onChanged: () => void;
}) {
  const [merging, setMerging] = useState(false);
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);

  const options = useMemo(
    () => names.map((row) => ({ value: String(row.id), label: row.name })),
    [names],
  );

  const run = async (work: () => Promise<string>) => {
    setBusy(true);
    try {
      toast.success(await work());
      onChanged();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not resolve the proposal");
      // The proposal may already be resolved elsewhere; refresh either way.
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const approve = () =>
    run(async () => {
      await approveCrystalProposal(proposal.id);
      return `"${proposal.name}" added as a crystal name`;
    });

  const merge = () =>
    run(async () => {
      const chosen = names.find((row) => String(row.id) === target);
      if (!chosen) throw new Error("Choose the crystal name to merge into.");
      const result = await mergeCrystalProposal(proposal.id, chosen.id);
      const touched = result.items + result.lines;
      return `"${proposal.name}" merged into "${chosen.name}" (${touched} record${touched === 1 ? "" : "s"} renamed)`;
    });

  return (
    <li className="space-y-3 px-4 py-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="truncate font-medium text-foreground">{proposal.name}</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Store className="h-3 w-3" />
              {proposal.tenantName || "Unknown store"}
            </span>
            <span>
              Used {proposal.timesUsed} time{proposal.timesUsed === 1 ? "" : "s"}
            </span>
            <span>Proposed {formatDate(proposal.createdAt)}</span>
          </p>
        </div>
        {!merging ? (
          <div className="flex shrink-0 gap-2">
            <Button
              type="button"
              variant="apex"
              size="sm"
              disabled={busy}
              className="h-9 cursor-pointer gap-1.5 rounded-lg px-3 text-xs font-semibold"
              onClick={() => void approve()}
            >
              <CheckCircle2 className="h-4 w-4" />
              Approve as new
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy || names.length === 0}
              title={names.length === 0 ? "Add a crystal name first" : undefined}
              className="h-9 cursor-pointer gap-1.5 rounded-lg px-3 text-xs font-semibold"
              onClick={() => setMerging(true)}
            >
              <GitMerge className="h-4 w-4" />
              Merge
            </Button>
          </div>
        ) : null}
      </div>
      {merging ? (
        <div className="space-y-2 rounded-xl border border-white/10 bg-white/3 p-3">
          <p className="text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{proposal.name}</span>{" "}
            is the same as the crystal name you pick. It is renamed to it
            wherever it is used.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <div className="min-w-56 flex-1">
              <ApexFilterCombobox
                label={`Crystal name to merge ${proposal.name} into`}
                value={target}
                onChange={setTarget}
                options={options}
                placeholder="Search crystal names…"
                emptyText="No crystal names."
              />
            </div>
            <Button
              type="button"
              variant="apex"
              disabled={busy || !target}
              className="h-10 cursor-pointer gap-1.5 rounded-xl px-4 text-sm font-semibold"
              onClick={() => void merge()}
            >
              <GitMerge className="h-4 w-4" />
              {busy ? "Merging…" : "Merge"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={busy}
              aria-label="Cancel merge"
              className="h-10 w-10 cursor-pointer rounded-xl"
              onClick={() => {
                setMerging(false);
                setTarget("");
              }}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : null}
    </li>
  );
}

export function ApexCrystalNames({ names, proposals, onChanged }: Props) {
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const removeName = async (row: CrystalNameRow) => {
    setBusyId(row.id);
    try {
      await deleteCrystalName(row.id);
      toast.success("Crystal name deleted");
      onChanged();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setBusyId(null);
    }
  };

  const save = async () => {
    if (!editor) return;
    setSaving(true);
    try {
      if (editor.id) {
        await saveCrystalName({ id: editor.id, name: editor.name });
        toast.success("Crystal name updated");
      } else {
        const all = [editor.name, ...editor.extra].filter((n) => n.trim());
        await createCrystalNames(all);
        toast.success(all.length === 1 ? "Crystal name added" : `${all.length} crystal names added`);
      }
      setEditor(null);
      onChanged();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const columns = useMemo<ColumnDef<CrystalNameRow>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Item name",
        meta: { label: "Item name" },
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 text-[var(--apex-teal)]">
              <Gem className="h-4 w-4" />
            </span>
            <span className="truncate font-medium text-foreground">
              {row.original.name}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "createdAt",
        header: "Added",
        meta: { label: "Added" },
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {formatDate(row.original.createdAt)}
          </span>
        ),
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-8 w-8 cursor-pointer rounded-lg"
              aria-label={`Edit ${row.original.name}`}
              onClick={() => setEditor({ id: row.original.id, name: row.original.name, extra: [] })}
            >
              <PencilLine className="h-4 w-4" />
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 cursor-pointer rounded-lg text-destructive/80 hover:bg-destructive/10 hover:text-destructive"
                  disabled={busyId === row.original.id}
                  aria-label={`Delete ${row.original.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete crystal name</AlertDialogTitle>
                  <AlertDialogDescription>
                    Removes{" "}
                    <span className="font-medium text-foreground">
                      {row.original.name}
                    </span>{" "}
                    from the list stores pick from. Items and registrations that
                    already use it keep their name.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    className="rounded-xl font-semibold"
                    onClick={() => void removeName(row.original)}
                  >
                    Delete name
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- removeName only closes over onChanged
    [busyId, onChanged],
  );

  const nameMissing = editor
    ? !editor.name.trim() ||
      (!editor.id && editor.extra.some((n) => !n.trim()))
    : true;

  return (
    <div className="space-y-8">
      {proposals.length > 0 ? (
        <section className="apex-panel-surface overflow-hidden rounded-2xl border border-[var(--apex-gold)]/30">
          <header className="flex flex-wrap items-center gap-3 border-b border-white/8 px-4 py-3.5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--apex-gold)]/15 text-[var(--apex-gold)]">
              <Lightbulb className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-foreground">
                Proposed names
                <span className="ml-2 rounded-full border border-[var(--apex-gold)]/35 bg-[var(--apex-gold)]/10 px-2 py-0.5 text-xs font-medium text-[var(--apex-gold)]">
                  {proposals.length}
                </span>
              </h2>
              <p className="text-xs text-muted-foreground">
                Typed in a store but not on the list. Each stays here until you
                approve it as new or merge it into an existing name.
              </p>
            </div>
          </header>
          <ul className="divide-y divide-white/8">
            {proposals.map((proposal) => (
              <ProposalRow
                key={proposal.id}
                proposal={proposal}
                names={names}
                onChanged={onChanged}
              />
            ))}
          </ul>
        </section>
      ) : null}

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-muted-foreground">
            {names.length} crystal name{names.length === 1 ? "" : "s"}
          </span>
          <Button
            variant="apex"
            className={PRIMARY_BUTTON}
            onClick={() => setEditor({ name: "", extra: [] })}
          >
            <Plus className="h-4 w-4" />
            Add crystal name
          </Button>
        </div>
        <div className="apex-panel-surface overflow-hidden rounded-2xl border border-white/8">
          <ApexDataTable
            columns={columns}
            data={names}
            noun="crystal names"
            pageSize={10}
            showToolbar
            searchPlaceholder="Search crystal names…"
            emptyState={
              <p className="px-6 py-10 text-center text-sm text-muted-foreground">
                No crystal names yet. Add the first one, or approve a name a store
                proposes.
              </p>
            }
          />
        </div>
      </div>

      <Dialog open={editor != null} onOpenChange={(open) => !open && setEditor(null)}>
        <DialogContent className="gap-0 overflow-hidden border-border/60 p-0 sm:max-w-md">
          <div className="h-1 w-full bg-linear-to-r from-[var(--apex-teal)] via-[var(--apex-gold)] to-[var(--apex-teal)]" />
          <DialogHeader className="border-b border-border/50 px-6 py-5 text-left">
            <DialogTitle>
              {editor?.id ? "Edit crystal name" : "New crystal name"}
            </DialogTitle>
            <DialogDescription>
              {editor?.id
                ? "Renaming only changes the list. Items already registered keep the name they have."
                : "Add one or more names. Stores will see them in the Register item-name list."}
            </DialogDescription>
          </DialogHeader>
          {editor ? (
            <form
              id="crystal-name-form"
              className="max-h-[min(58vh,30rem)] space-y-2 overflow-y-auto px-6 py-5"
              onSubmit={(event) => {
                event.preventDefault();
                if (!nameMissing && !saving) void save();
              }}
            >
              <Label htmlFor="crystal-name">
                Item name <span className="text-[var(--apex-gold)]">*</span>
              </Label>
              <Input
                id="crystal-name"
                autoFocus
                className="h-10"
                placeholder="e.g. Sunflower cooking oil 5L"
                maxLength={255}
                value={editor.name}
                onChange={(event) => setEditor({ ...editor, name: event.target.value })}
              />
              {!editor.id ? (
                <div className="space-y-2 pt-1">
                  {editor.extra.map((value, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Input
                        aria-label={`Item name ${index + 2}`}
                        className="h-10"
                        placeholder="Another item name"
                        maxLength={255}
                        value={value}
                        onChange={(event) =>
                          setEditor({
                            ...editor,
                            extra: editor.extra.map((v, i) =>
                              i === index ? event.target.value : v,
                            ),
                          })
                        }
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label="Remove line"
                        className="h-9 w-9 shrink-0 cursor-pointer text-destructive/80 hover:text-destructive"
                        onClick={() =>
                          setEditor({
                            ...editor,
                            extra: editor.extra.filter((_, i) => i !== index),
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    className="h-9 cursor-pointer gap-1.5 rounded-lg text-xs font-semibold"
                    onClick={() => setEditor({ ...editor, extra: [...editor.extra, ""] })}
                  >
                    <Plus className="h-4 w-4" />
                    Add line
                  </Button>
                </div>
              ) : null}
            </form>
          ) : null}
          <DialogFooter className="mx-0 mb-0 rounded-none border-t border-border/50 bg-black/20 px-6 py-4">
            <Button
              type="button"
              variant="outline"
              className="h-10 cursor-pointer rounded-xl px-4 font-semibold"
              onClick={() => setEditor(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="crystal-name-form"
              variant="apex"
              disabled={saving || nameMissing}
              className="h-10 cursor-pointer gap-2 rounded-xl px-5 text-sm font-semibold"
            >
              {saving ? "Saving…" : editor?.id ? "Save changes" : editor && editor.extra.length ? `Create ${editor.extra.length + 1} names` : "Create name"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
