
import { useCallback, useEffect, useRef, useState } from "react";

import {
  getRegisterSummary,
  buildOrderedEntries,
} from "./annualRegisterUtils";

import {
  createAnnualRegister,
  createRegisterSnapshot,
  finaliseAnnualRegister,
  getAnnualRegister,
  listAnnualRegisters,
  listRegisterEntries,
  listRegisterHistory,
  recordRegisterHistory,
  saveEntryOrder,
  setEntryHead,
  setEntryIncluded,
  setEntryNumber,
  setRegisterStatus,
  splitBranchInDraft,
  undoBranchSplitInDraft,
  deleteAnnualRegisterDraft,
  resyncAnnualRegisterDraft,
} from "./annualRegisterService";

export default function useAnnualRegister() {
  const [registers, setRegisters] = useState([]);
  const [selectedRegisterId, setSelectedRegisterId] = useState("");
  const [selectedRegister, setSelectedRegister] = useState(null);
  const [entries, setEntries] = useState([]);
  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [error, setError] = useState("");

  const actionLock = useRef(false);
  const selectedIdRef = useRef("");
  const entriesRef = useRef([]);
  const reorderQueueRef = useRef(Promise.resolve());
  const reorderVersionRef = useRef(0);
  const latestOrderRef = useRef(null);

  const updateEntries = useCallback((nextEntries) => {
    entriesRef.current = nextEntries;
    setEntries(nextEntries);
  }, []);

  const loadSelectedRegister = useCallback(async (registerId) => {
    if (!registerId) {
      setSelectedRegister(null);
      updateEntries([]);
      setHistory([]);
      return;
    }

    const [register, registerEntries, registerHistory] = await Promise.all([
      getAnnualRegister(registerId),
      listRegisterEntries(registerId),
      listRegisterHistory(registerId),
    ]);

    setSelectedRegister(register);
    updateEntries(registerEntries);
    setHistory(registerHistory);
  }, [updateEntries]);

  const refresh = useCallback(async () => {
    setError("");
    setLoading(true);

    try {
      const data = await listAnnualRegisters();
      setRegisters(data);

      const currentId = selectedIdRef.current;
      const nextId =
        data.find((item) => item.id === currentId)?.id ??
        data[0]?.id ??
        "";

      selectedIdRef.current = nextId;
      setSelectedRegisterId(nextId);

      await loadSelectedRegister(nextId);
    } catch (loadError) {
      setError(loadError?.message || "Unable to load annual registers.");
    } finally {
      setLoading(false);
    }
  }, [loadSelectedRegister]);

  useEffect(() => {
    let cancelled = false;

    async function initialLoad() {
      setLoading(true);
      setError("");

      try {
        const data = await listAnnualRegisters();
        if (cancelled) return;

        setRegisters(data);

        const initialId = data[0]?.id ?? "";
        selectedIdRef.current = initialId;
        setSelectedRegisterId(initialId);

        if (initialId) {
          const [register, registerEntries, registerHistory] =
            await Promise.all([
              getAnnualRegister(initialId),
              listRegisterEntries(initialId),
              listRegisterHistory(initialId),
            ]);

          if (cancelled) return;

          setSelectedRegister(register);
          updateEntries(registerEntries);
          setHistory(registerHistory);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError?.message || "Unable to load annual registers.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    initialLoad();

    return () => {
      cancelled = true;
    };
  }, [updateEntries]);

  const selectRegister = useCallback(async (registerId) => {
    if (actionLock.current || reorderVersionRef.current > 0 && latestOrderRef.current) {
      return;
    }

    selectedIdRef.current = registerId;
    setSelectedRegisterId(registerId);
    setError("");
    setLoading(true);

    try {
      await loadSelectedRegister(registerId);
    } catch (loadError) {
      setError(loadError?.message || "Unable to open this register.");
    } finally {
      setLoading(false);
    }
  }, [loadSelectedRegister]);

  const runAction = useCallback(async (action, options = {}) => {
    if (actionLock.current) {
      throw new Error("Another register operation is already running.");
    }

    if (savingOrder) {
      throw new Error("Please wait for the register order to finish saving.");
    }

    actionLock.current = true;
    setWorking(true);
    setError("");

    try {
      const result = await action();

      const data = await listAnnualRegisters();
      setRegisters(data);

      const targetId = options.registerId ?? selectedIdRef.current;

      if (targetId && data.some((item) => item.id === targetId)) {
        selectedIdRef.current = targetId;
        setSelectedRegisterId(targetId);
        await loadSelectedRegister(targetId);
      } else {
        const fallbackId = data[0]?.id ?? "";
        selectedIdRef.current = fallbackId;
        setSelectedRegisterId(fallbackId);
        await loadSelectedRegister(fallbackId);
      }

      return result;
    } catch (actionError) {
      setError(actionError?.message || "The operation failed.");
      throw actionError;
    } finally {
      actionLock.current = false;
      setWorking(false);
    }
  }, [loadSelectedRegister, savingOrder]);

  const createDraft = useCallback(async ({ name, year, populateSnapshot }) => {
    let createdRegisterId = "";

    return runAction(
      async () => {
        const register = await createAnnualRegister({ name, year });
        createdRegisterId = register.id;

        if (populateSnapshot) {
          try {
            await createRegisterSnapshot(register.id);
          } catch (snapshotError) {
            throw new Error(
              `The draft was created, but copying current memberships failed: ${snapshotError.message}`,
            );
          }
        }

        await recordRegisterHistory(register.id, "REGISTER_READY", {
          snapshot_created: Boolean(populateSnapshot),
        });

        return register;
      },
      {
        get registerId() {
          return createdRegisterId;
        },
      },
    );
  }, [runAction]);

  const changeStatus = useCallback(async (nextStatus) => {
    if (!selectedRegisterId) return;

    if (!["Draft", "Under Review"].includes(nextStatus)) {
      throw new Error("This status cannot be set manually.");
    }

    if (nextStatus === "Under Review" && selectedRegister?.status !== "Draft") {
      throw new Error("Only a draft register can be submitted for review.");
    }

    if (nextStatus === "Under Review") {
      const summary = getRegisterSummary(entriesRef.current);

      if (summary.entriesNeedingReview > 0) {
        throw new Error(
          `Cannot submit this register: ${summary.entriesNeedingReview} included entries need review. Correct duplicate, missing or invalid numbers and head designations first.`,
        );
      }
    }

    return runAction(() => setRegisterStatus(selectedRegisterId, nextStatus));
  }, [runAction, selectedRegister?.status, selectedRegisterId]);

  const finaliseSelectedRegister = useCallback(async () => {
    if (!selectedRegisterId) {
      throw new Error("Select the register you want to finalise.");
    }

    if (selectedRegister?.status !== "Under Review") {
      throw new Error("Only an Under Review register can be finalised.");
    }

    const summary = getRegisterSummary(entriesRef.current);

    if (summary.entriesNeedingReview > 0) {
      throw new Error(
        `Cannot finalise this register: ${summary.entriesNeedingReview} included entries still need review.`,
      );
    }

    return runAction(() => finaliseAnnualRegister(selectedRegisterId));
  }, [runAction, selectedRegister?.status, selectedRegisterId]);

  const toggleEntryIncluded = useCallback(
    (entry, included) =>
      runAction(() => setEntryIncluded(entry, included)),
    [runAction],
  );

  const designateHead = useCallback(
    (entry, memberId) =>
      runAction(() => setEntryHead(entry, memberId)),
    [runAction],
  );

  /**
   * Reordering is deliberately separate from runAction().
   * It updates local state immediately and saves only the latest order.
   */
  const reorderEntries = useCallback((nextEntries) => {
    if (!selectedRegisterId) return Promise.resolve();

    if (actionLock.current) {
      return Promise.reject(
        new Error("Another register operation is running."),
      );
    }

    const registerId = selectedRegisterId;
    const version = ++reorderVersionRef.current;

    let optimisticEntries;

    try {
      optimisticEntries = buildOrderedEntries(nextEntries);
    } catch (buildError) {
      setError(buildError.message);
      return Promise.reject(buildError);
    }

    latestOrderRef.current = {
      registerId,
      version,
      entries: optimisticEntries,
    };

    updateEntries(optimisticEntries);
    setSavingOrder(true);
    setError("");

    // The queued save reads latestOrderRef at execution time.
    // Multiple quick drags therefore collapse into the newest order.
    const task = reorderQueueRef.current.then(async () => {
      const latest = latestOrderRef.current;

      if (!latest || latest.registerId !== registerId) return;

      const savedEntries = await saveEntryOrder(
        registerId,
        latest.entries,
      );

      if (latest.version === reorderVersionRef.current) {
        updateEntries(savedEntries);
        latestOrderRef.current = null;
      }
    });

    reorderQueueRef.current = task.catch(() => {});

    return task
      .catch((saveError) => {
        if (version === reorderVersionRef.current) {
          setError(
            saveError?.message || "Unable to save the new register order.",
          );

          // Do not restore an old array. Fetch the persisted order once
          // after a failed save so the editor returns to database truth.
          return listRegisterEntries(registerId).then((freshEntries) => {
            updateEntries(freshEntries);
            latestOrderRef.current = null;
          }).then(() => {
            throw saveError;
          });
        }

        throw saveError;
      })
      .finally(() => {
        if (version === reorderVersionRef.current) {
          setSavingOrder(false);
        }
      });
  }, [selectedRegisterId, updateEntries]);

  const updateEntryNumber = useCallback(
    (entry, value) =>
      runAction(() => setEntryNumber(entry, value)),
    [runAction],
  );

  const splitBranch = useCallback(
    (entry, label) =>
      runAction(() => splitBranchInDraft(entry, label)),
    [runAction],
  );

  const undoSplitBranch = useCallback(
    (entry) =>
      runAction(() => undoBranchSplitInDraft(entry)),
    [runAction],
  );

  const deleteDraft = useCallback(async (registerId = selectedRegisterId) => {
    if (!registerId) {
      throw new Error("Select a draft to delete.");
    }

    return runAction(
      () => deleteAnnualRegisterDraft(registerId),
      {
        get registerId() {
          return selectedIdRef.current === registerId
            ? ""
            : selectedIdRef.current;
        },
      },
    );
  }, [runAction, selectedRegisterId]);

  const resyncDraft = useCallback(async () => {
    if (!selectedRegisterId) {
      throw new Error("Select a draft register first.");
    }

    return runAction(() => resyncAnnualRegisterDraft(selectedRegisterId));
  }, [runAction, selectedRegisterId]);

  return {
    registers,
    selectedRegisterId,
    selectedRegister,
    entries,
    history,
    loading,
    working,
    savingOrder,
    error,
    setError,
    selectRegister,
    refresh,
    createDraft,
    changeStatus,
    finaliseSelectedRegister,
    toggleEntryIncluded,
    designateHead,
    reorderEntries,
    updateEntryNumber,
    splitBranch,
    undoSplitBranch,
    deleteDraft,
    resyncDraft,
  };
}
