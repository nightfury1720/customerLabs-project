import React, { useCallback, useEffect, useMemo, useRef, useState, useId } from 'react';

type SchemaOption = {
  label: string;
  value: string;
};

const ALL_SCHEMA_OPTIONS: SchemaOption[] = [
  { label: 'First Name', value: 'first_name' },
  { label: 'Last Name', value: 'last_name' },
  { label: 'Gender', value: 'gender' },
  { label: 'Age', value: 'age' },
  { label: 'Account Name', value: 'account_name' },
  { label: 'City', value: 'city' },
  { label: 'State', value: 'state' },
];

type SelectedSchema = {
  id: string; // stable key for list items
  value: string; // one of SchemaOption.value
};

function App(): JSX.Element {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [segmentName, setSegmentName] = useState('');
  const [stagedSelection, setStagedSelection] = useState<string>('');
  const [selectedSchemas, setSelectedSchemas] = useState<SelectedSchema[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);

  const saveButtonRef = useRef<HTMLButtonElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const modalTitleId = useId();
  const nameInputId = useId();

  const selectedValues = useMemo(() => new Set(selectedSchemas.map(s => s.value)), [selectedSchemas]);

  // Options available to pick in the top dropdown are those not already selected
  const availableOptions: SchemaOption[] = useMemo(() => {
    return ALL_SCHEMA_OPTIONS.filter(o => !selectedValues.has(o.value));
  }, [selectedValues]);

  const handleAddNewSchema = useCallback((): void => {
    if (!stagedSelection) return;
    // Append new schema dropdown to blue box
    setSelectedSchemas(prev => [
      ...prev,
      { id: crypto.randomUUID(), value: stagedSelection },
    ]);
    // Reset the top dropdown and its selection
    setStagedSelection('');
  }, [stagedSelection]);

  const handleChangeSchemaAt = useCallback((id: string, newValue: string): void => {
    setSelectedSchemas(prev => prev.map(item => item.id === id ? { ...item, value: newValue } : item));
  }, []);

  const handleRemoveSchemaAt = useCallback((id: string): void => {
    setSelectedSchemas(prev => prev.filter(item => item.id !== id));
  }, []);

  const canSubmit = segmentName.trim().length > 0 && selectedSchemas.length > 0 && !isSubmitting;

  const payload = useMemo(() => {
    // Output schema as array of objects: { value: Label }
    const schema = selectedSchemas.map(item => {
      const opt = ALL_SCHEMA_OPTIONS.find(o => o.value === item.value);
      const label = opt ? opt.label : item.value;
      return { [item.value]: label } as Record<string, string>;
    });
    return {
      segment_name: segmentName.trim(),
      schema,
    };
  }, [segmentName, selectedSchemas]);

  const handleSubmit = useCallback(async (e?: React.FormEvent): Promise<void> => {
    if (e) e.preventDefault();
    if (!canSubmit) return;
    try {
      setIsSubmitting(true);
      setSubmitMessage(null);

      const webhookUrl = import.meta.env.VITE_WEBHOOK_URL as string | undefined;
      if (!webhookUrl) {
        throw new Error('Missing VITE_WEBHOOK_URL in environment');
      }

      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Request failed: ${res.status} ${text}`);
      }

      setSubmitMessage('Segment saved successfully!');
      // Optionally reset
      setSegmentName('');
      setSelectedSchemas([]);
      setStagedSelection('');
      // return focus back to the trigger button
      setIsModalOpen(false);
      setTimeout(() => saveButtonRef.current?.focus(), 0);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setSubmitMessage(`Failed to save: ${message}`);
    } finally {
      setIsSubmitting(false);
    }
  }, [canSubmit, payload]);

  const closeModal = useCallback((): void => {
    setIsModalOpen(false);
    setTimeout(() => saveButtonRef.current?.focus(), 0);
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent): void => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      closeModal();
    }
  }, [closeModal]);

  useEffect(() => {
    if (isModalOpen) {
      // focus the name input when modal opens for better accessibility
      nameInputRef.current?.focus();
    }
  }, [isModalOpen]);

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-6">
      <button
        type="button"
        onClick={() => setIsModalOpen(true)}
        ref={saveButtonRef}
        className="px-6 py-3 rounded-md border border-white text-white bg-transparent hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/40"
      >
        Save segment
      </button>

      {isModalOpen && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/40" aria-hidden="true" onClick={closeModal} />
          <div
            className="relative ml-auto h-full w-full max-w-xl bg-white text-gray-800 shadow-xl flex flex-col"
            role="dialog"
            aria-modal="true"
            aria-labelledby={modalTitleId}
            onKeyDown={handleKeyDown}
          >
            <div className="bg-teal-700 text-white px-6 py-4 flex items-center gap-3">
              <button className="text-white/90 hover:text-white" onClick={closeModal} aria-label="Close">
                ←
              </button>
              <h2 id={modalTitleId} className="text-lg font-semibold">Saving Segment</h2>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
              <div className="space-y-2">
                <label htmlFor={nameInputId} className="text-sm font-medium text-gray-700">Enter the Name of the Segment</label>
                <input
                  id={nameInputId}
                  ref={nameInputRef}
                  value={segmentName}
                  onChange={e => setSegmentName(e.target.value)}
                  placeholder="Name of the segment"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-blue/40"
                />
              </div>

              <div className="text-sm text-gray-600">
                <p>To save your segment, you need to add the schemas to build the query</p>
                <div className="mt-2 flex items-center gap-4">
                  <div className="flex items-center gap-2"><span className="inline-block h-2 w-2 rounded-full bg-emerald-500" /> <span>- User Traits</span></div>
                  <div className="flex items-center gap-2"><span className="inline-block h-2 w-2 rounded-full bg-rose-500" /> <span>- Group Traits</span></div>
                </div>
              </div>

              <div className="rounded-lg border border-brand-blue bg-cyan-50 p-4 space-y-3">
                {selectedSchemas.map((item) => {
                  const usedByOthers = new Set(selectedSchemas.filter(s => s.id !== item.id).map(s => s.value));
                  const optionsForThis = ALL_SCHEMA_OPTIONS.filter(o => !usedByOthers.has(o.value));
                  return (
                    <div key={item.id} className="flex items-center gap-3">
                      <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
                      <select
                        value={item.value}
                        onChange={e => handleChangeSchemaAt(item.id, e.target.value)}
                        className="flex-1 rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-blue/40"
                      >
                        {optionsForThis.map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleRemoveSchemaAt(item.id)}
                        className="text-gray-500 hover:text-gray-700"
                        aria-label={`Remove ${item.value}`}
                      >
                        −
                      </button>
                    </div>
                  );
                })}

                <div className="flex items-center gap-3">
                  <span className="inline-block h-2 w-2 rounded-full bg-gray-300" />
                  <select
                    value={stagedSelection}
                    onChange={e => setStagedSelection(e.target.value)}
                    className="flex-1 rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-blue/40"
                  >
                    <option value="" disabled>
                      Add schema to segment
                    </option>
                    {availableOptions.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleAddNewSchema}
                  disabled={!stagedSelection}
                  className="text-sm text-emerald-600 disabled:text-gray-400"
                >
                  + Add new schema
                </button>
              </div>

              {submitMessage && (
                <div role="status" className={`text-sm ${submitMessage.startsWith('Failed') ? 'text-rose-600' : 'text-emerald-700'}`}>
                  {submitMessage}
                </div>
              )}

              <div className="pt-2 border-t border-gray-200 flex items-center justify-between">
                <button
                  type="submit"
                  disabled={!canSubmit}
                  className="px-4 py-2 rounded-md bg-emerald-600 text-white disabled:bg-gray-300 disabled:text-gray-600"
                >
                  {isSubmitting ? 'Saving…' : 'Save the Segment'}
                </button>
                <button
                  type="button"
                  className="px-4 py-2 rounded-md border border-gray-300 hover:bg-gray-100"
                  onClick={closeModal}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;


