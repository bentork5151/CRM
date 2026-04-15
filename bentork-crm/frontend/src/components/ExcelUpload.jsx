import { useRef, useState, useCallback } from 'react';
import {
  UploadCloud, FileSpreadsheet, CheckCircle2, AlertTriangle,
  X, Eye, Save, ChevronDown, ChevronUp, Loader2
} from 'lucide-react';
import { uploadAPI } from '../services/api';
import toast from 'react-hot-toast';

/* ── tiny helpers ─────────────────────────────────────────── */
const fmtBytes = (n) => n < 1024 ? `${n} B` : n < 1048576 ? `${(n/1024).toFixed(1)} KB` : `${(n/1048576).toFixed(1)} MB`;

function StatusBadge({ valid }) {
  return valid
    ? <span className="badge-green">✓ Valid</span>
    : <span className="badge-red">✗ Invalid</span>;
}

function ErrorRows({ rows }) {
  const [show, setShow] = useState(false);
  if (!rows?.length) return null;
  return (
    <div className="mt-3">
      <button onClick={() => setShow(p => !p)}
        className="flex items-center gap-2 text-xs font-semibold text-red-600 hover:text-red-700">
        {show ? <ChevronUp className="w-3.5 h-3.5"/> : <ChevronDown className="w-3.5 h-3.5"/>}
        {rows.length} invalid row{rows.length > 1 ? 's' : ''} detected
      </button>
      {show && (
        <div className="mt-2 rounded-xl overflow-hidden border border-red-100">
          <table className="w-full text-xs">
            <thead><tr className="bg-red-50"><th className="px-3 py-2 text-left">Row</th><th className="px-3 py-2 text-left">Name</th><th className="px-3 py-2 text-left">Phone</th><th className="px-3 py-2 text-left">Error(s)</th></tr></thead>
            <tbody>{rows.map((r,i) => (
              <tr key={i} className="border-t border-red-50">
                <td className="px-3 py-2 text-gray-500">{r.rowNumber}</td>
                <td className="px-3 py-2">{r.name}</td>
                <td className="px-3 py-2">{r.phone}</td>
                <td className="px-3 py-2 text-red-600">{r.errors?.join('; ')}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ── Main component ─────────────────────────────────────────── */
export default function ExcelUpload({ onBatchSaved }) {
  const inputRef            = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [preview,  setPreview]  = useState(null);   // { tempFile, summary, valid[], invalid[], totalValid, totalInvalid }
  const [saving,   setSaving]   = useState(false);
  const [showAll,  setShowAll]  = useState(false);

  /* ── drag handlers ─────────────────────────────────────────── */
  const stopDefault = (e) => { e.preventDefault(); e.stopPropagation(); };
  const onDragEnter = (e) => { stopDefault(e); setDragging(true);  };
  const onDragLeave = (e) => { stopDefault(e); setDragging(false); };
  const onDrop      = (e) => { stopDefault(e); setDragging(false); handleFile(e.dataTransfer.files[0]); };
  const onPick      = (e) => handleFile(e.target.files[0]);

  /* ── upload & preview ──────────────────────────────────────── */
  const handleFile = useCallback(async (file) => {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx','xls','csv'].includes(ext)) {
      return toast.error('Only .xlsx / .xls / .csv files accepted.');
    }
    const maxMB = 10;
    if (file.size > maxMB * 1024 * 1024) return toast.error(`File must be under ${maxMB} MB.`);

    setLoading(true);
    setPreview(null);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await uploadAPI.preview(form);
      setPreview({ ...res.data, fileName: file.name, fileSize: fmtBytes(file.size) });
      toast.success(`Preview ready — ${res.data.totalValid} valid rows found.`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }, []);

  /* ── confirm save ──────────────────────────────────────────── */
  async function handleConfirm() {
    if (!preview?.tempFile) return;
    setSaving(true);
    try {
      const res = await uploadAPI.confirm({ tempFile: preview.tempFile, fileName: preview.fileName });
      toast.success(res.data.message);
      setPreview(null);
      onBatchSaved?.(res.data.batchId);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  const displayRows = showAll ? preview?.valid : preview?.valid?.slice(0, 8);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* ── Drop zone ──────────────────────────────────────────── */}
      <div
        onDragEnter={onDragEnter} onDragOver={onDragEnter}
        onDragLeave={onDragLeave} onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-2xl px-8 py-12 text-center cursor-pointer
          transition-all duration-200 select-none
          ${dragging ? 'border-blue-500 bg-blue-50 scale-[1.01]' : 'border-gray-200 bg-white hover:border-blue-400 hover:bg-blue-50/40'}
          ${loading ? 'pointer-events-none opacity-60' : ''}`}
      >
        <input ref={inputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={onPick} />

        {loading ? (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-10 h-10 text-blue-500 spinner" />
            <p className="font-semibold text-gray-700">Parsing file…</p>
            <p className="text-sm text-gray-400">Validating rows, checking phone numbers</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="w-16 h-16 bg-blue-50 border-2 border-blue-100 rounded-2xl flex items-center justify-center">
              <UploadCloud className="w-8 h-8 text-blue-500" />
            </div>
            <div>
              <p className="font-bold text-gray-800 text-lg">Drop your Excel file here</p>
              <p className="text-sm text-gray-500 mt-1">or <span className="text-blue-600 font-semibold">browse to upload</span></p>
            </div>
            <div className="flex items-center gap-3 mt-1">
              {['.xlsx', '.xls', '.csv'].map(e => (
                <span key={e} className="badge-blue">{e}</span>
              ))}
              <span className="text-xs text-gray-400">Max 10 MB</span>
            </div>
            <div className="mt-3 bg-amber-50 border border-amber-100 rounded-xl px-4 py-2.5 text-xs text-amber-700 text-left max-w-md">
              <strong>Required columns:</strong> <code>Name</code>, <code>Phone No</code> (or Phone, Mobile…)<br/>
              <strong>Optional:</strong> <code>Email</code> — also accepted as Email Address, E-mail, etc.
            </div>
          </div>
        )}
      </div>

      {/* ── Preview panel ──────────────────────────────────────── */}
      {preview && (
        <div className="card animate-slide-up overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-slate-50/50">
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="w-5 h-5 text-blue-600" />
              <div>
                <p className="font-semibold text-gray-900 text-sm">{preview.fileName}</p>
                <p className="text-xs text-gray-400">{preview.fileSize}</p>
              </div>
            </div>
            <button onClick={() => setPreview(null)} className="btn-icon"><X className="w-4 h-4" /></button>
          </div>

          {/* Summary pills */}
          <div className="px-6 py-4 flex flex-wrap gap-3 border-b border-gray-100">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2">
              <Eye className="w-4 h-4 text-slate-500" />
              <span className="text-sm font-semibold text-slate-700">{preview.summary.totalRows} rows</span>
            </div>
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span className="text-sm font-semibold text-emerald-700">{preview.totalValid} valid</span>
            </div>
            {preview.totalInvalid > 0 && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-100 rounded-xl px-4 py-2">
                <AlertTriangle className="w-4 h-4 text-red-500" />
                <span className="text-sm font-semibold text-red-700">{preview.totalInvalid} invalid</span>
              </div>
            )}
          </div>

          {/* Data table */}
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {displayRows?.map((row, i) => (
                  <tr key={i}>
                    <td className="text-gray-400 text-xs">{row.rowNumber}</td>
                    <td className="font-medium">{row.name}</td>
                    <td className="font-mono text-xs">{row.phone}</td>
                    <td className="text-gray-500 text-xs">{row.email || <span className="text-gray-300">—</span>}</td>
                    <td><StatusBadge valid={true} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Show more */}
          {preview.totalValid > 8 && (
            <div className="text-center py-3 border-t border-gray-50">
              <button onClick={() => setShowAll(p => !p)}
                className="text-xs text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1 mx-auto">
                {showAll ? <><ChevronUp className="w-3.5 h-3.5"/> Show less</> : <><ChevronDown className="w-3.5 h-3.5"/> Show all {preview.totalValid} rows</>}
              </button>
            </div>
          )}

          {/* Error rows */}
          <div className="px-6 pb-4">
            <ErrorRows rows={preview.invalid} />
          </div>

          {/* Action buttons */}
          <div className="px-6 pb-6 flex gap-3">
            <button onClick={() => setPreview(null)} className="btn-ghost">
              <X className="w-4 h-4" /> Discard
            </button>
            <button onClick={handleConfirm} disabled={saving || preview.totalValid === 0} className="btn-success">
              {saving ? <Loader2 className="w-4 h-4 spinner" /> : <Save className="w-4 h-4" />}
              {saving ? 'Saving…' : `Save ${preview.totalValid} Contacts to Database`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
