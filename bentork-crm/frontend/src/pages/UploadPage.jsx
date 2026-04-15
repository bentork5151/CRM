import { useEffect, useState, useCallback } from 'react';
import { FolderOpen, Trash2, Eye, ChevronDown, ChevronUp, RefreshCw, Loader2 } from 'lucide-react';
import ExcelUpload from '../components/ExcelUpload';
import LeadsTable  from '../components/LeadsTable';
import Topbar      from '../components/Topbar';
import { uploadAPI } from '../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

function BatchRow({ batch, onDelete }) {
  const [expanded, setExpanded] = useState(false);

  async function del() {
    if (!confirm(`Delete batch "${batch.fileName}" and all its contacts?`)) return;
    try {
      await uploadAPI.deleteBatch(batch.id);
      toast.success('Batch deleted');
      onDelete(batch.id);
    } catch (err) { toast.error(err.message); }
  }

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center gap-4 px-5 py-4">
        <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center flex-shrink-0">
          <FolderOpen className="w-5 h-5 text-emerald-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 truncate text-sm">{batch.fileName}</p>
          <p className="text-xs text-gray-400 mt-0.5">
            Uploaded {format(new Date(batch.createdAt), 'MMM d, yyyy HH:mm')}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <span className="badge-green">{batch.validRows} valid</span>
          {batch.invalidRows > 0 && <span className="badge-red">{batch.invalidRows} invalid</span>}
          <button onClick={() => setExpanded(p => !p)} className="btn-ghost px-3 py-2">
            {expanded ? <ChevronUp className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            <span className="text-xs">{expanded ? 'Hide' : 'View'}</span>
          </button>
          <button onClick={del} className="btn-icon text-red-400 hover:text-red-600 hover:bg-red-50">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
      {expanded && (
        <div className="border-t border-gray-100 px-5 pb-5 pt-4 bg-slate-50/30 animate-fade-in">
          <LeadsTable batchId={batch.id} compact />
        </div>
      )}
    </div>
  );
}

export default function UploadPage() {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadBatches = useCallback(async () => {
    setLoading(true);
    try {
      const res = await uploadAPI.batches();
      setBatches(res.data.batches);
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadBatches(); }, [loadBatches]);

  return (
    <>
      <Topbar title="Upload Contacts" />
      <div className="p-6 lg:p-8 max-w-5xl mx-auto space-y-8 animate-fade-in">
        {/* Upload zone */}
        <section>
          <h2 className="font-semibold text-gray-900 mb-3">Upload New Excel File</h2>
          <ExcelUpload onBatchSaved={() => loadBatches()} />
        </section>

        {/* Template hint */}
        <div className="bg-blue-50 border border-blue-100 rounded-2xl px-5 py-4 text-sm text-blue-800">
          <p className="font-semibold mb-1">📋 Expected Excel Format</p>
          <p>Column headers <strong>must</strong> include <code className="bg-blue-100 px-1 rounded">Name</code> and <code className="bg-blue-100 px-1 rounded">Phone No</code> (or Phone / Mobile / Contact).
            <code className="bg-blue-100 px-1 rounded ml-1">Email</code> is optional.</p>
          <p className="mt-1 text-blue-600 text-xs">Phone numbers will be auto-normalised to E.164 format (e.g. 09876543210 → +919876543210).</p>
        </div>

        {/* Previous batches */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">
              Previous Uploads
              <span className="ml-2 badge-gray">{batches.length}</span>
            </h2>
            <button onClick={loadBatches} className="btn-ghost text-sm">
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-7 h-7 text-blue-500 spinner" />
            </div>
          ) : batches.length === 0 ? (
            <div className="card-pad text-center py-12 text-gray-400">
              <FolderOpen className="w-10 h-10 mx-auto mb-3 text-gray-200" />
              <p className="font-medium">No uploads yet</p>
              <p className="text-sm mt-1">Drop an Excel file above to get started</p>
            </div>
          ) : (
            <div className="space-y-3">
              {batches.map(b => (
                <BatchRow key={b.id} batch={b}
                  onDelete={id => setBatches(prev => prev.filter(x => x.id !== id))} />
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
