'use client';
import { useState } from 'react';
import { ChevronRight, ChevronLeft, Loader2, Download, FileText, Check } from 'lucide-react';

type Field = {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'date' | 'select' | 'radio' | 'chips' | 'email' | 'tel' | 'url' | 'number';
  required?: boolean;
  options?: string[];
  default?: string | string[];
  placeholder?: string;
  hint?: string;
};

type Step = {
  title: string;
  description?: string;
  fields: string[]; // field keys
};

interface GeneratorFormProps {
  endpoint: string;
  templateSlug: string;
  fields: Field[];
  title: string;
  steps?: Step[];
}

function FieldInput({ field, value, onChange }: { field: Field; value: unknown; onChange: (k: string, v: unknown) => void }) {
  const inputBase = "w-full px-4 py-3 rounded-xl border border-zinc-200 bg-white text-zinc-900 text-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 placeholder:text-zinc-400";
  
  if (field.type === 'textarea') {
    return (
      <textarea
        value={(value as string) || ''}
        placeholder={field.placeholder}
        onChange={(e) => onChange(field.key, e.target.value)}
        required={field.required}
        rows={4}
        className={inputBase}
      />
    );
  }
  
  if (field.type === 'select') {
    return (
      <select
        value={(value as string) || ''}
        onChange={(e) => onChange(field.key, e.target.value)}
        required={field.required}
        className={inputBase}
      >
        <option value="">Pilih...</option>
        {field.options?.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    );
  }
  
  if (field.type === 'radio') {
    return (
      <div className="flex flex-wrap gap-3">
        {field.options?.map((o) => (
          <label key={o} className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name={field.key}
              value={o}
              checked={value === o || (!value && field.default === o)}
              onChange={(e) => onChange(field.key, e.target.value)}
              className="w-4 h-4 text-violet-600 border-border focus:ring-violet-500"
            />
            <span className="text-sm">{o}</span>
          </label>
        ))}
      </div>
    );
  }
  
  if (field.type === 'chips') {
    return (
      <div className="relative">
        <input
          type="text"
          value={Array.isArray(value) ? (value as string[]).join(', ') : (value as string) || ''}
          placeholder={field.placeholder || 'Pisahkan dengan koma'}
          onChange={(e) => {
            const v = e.target.value;
            onChange(field.key, v.includes(',') ? v.split(',').map((s) => s.trim()).filter(Boolean) : v);
          }}
          className={inputBase}
        />
        {field.hint && <p className="mt-1.5 text-xs text-muted-foreground">{field.hint}</p>}
      </div>
    );
  }
  
  // Default: text, email, tel, url, date, number
  return (
    <div className="relative">
      <input
        type={field.type}
        value={(value as string) || ''}
        placeholder={field.placeholder}
        onChange={(e) => onChange(field.key, e.target.value)}
        required={field.required}
        className={inputBase}
      />
      {field.hint && <p className="mt-1.5 text-xs text-muted-foreground">{field.hint}</p>}
    </div>
  );
}

function StepIndicator({ steps, currentStep, completedSteps }: {
  steps: Step[];
  currentStep: number;
  completedSteps: Set<number>;
}) {
  return (
    <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2">
      {steps.map((step, index) => {
        const isCompleted = completedSteps.has(index);
        const isCurrent = index === currentStep;
        const isPending = index > currentStep && !isCompleted;
        
        return (
          <div key={index} className="flex items-center">
            <div className="flex items-center gap-3">
              <div className="p-0.5"> {/* padding so ring-4 doesn't clip */}
                <div className={`
                  flex items-center justify-center w-9 h-9 rounded-xl text-sm font-semibold transition-all duration-300
                  ${isCompleted ? 'bg-success text-white' : ''}
                  ${isCurrent ? 'bg-brand-600 text-white ring-4 ring-brand-100' : ''}
                  ${isPending ? 'bg-muted text-muted-foreground' : ''}
                `}>
                  {isCompleted ? <Check className="w-4 h-4" /> : index + 1}
                </div>
              </div>
              <div className="hidden sm:block">
                <p className={`text-sm font-medium ${isCurrent ? 'text-foreground' : 'text-muted-foreground'}`}>
                  {step.title}
                </p>
              </div>
            </div>
            {index < steps.length - 1 && (
              <div className={`w-12 h-0.5 mx-4 rounded ${isCompleted ? 'bg-success' : 'bg-border'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

export function GeneratorForm({ endpoint, templateSlug, fields, title, steps: providedSteps }: GeneratorFormProps) {
  // Auto-generate steps if not provided (group fields by type or chunk them)
  const defaultSteps: Step[] = providedSteps || (() => {
    const infoFields = ['nama', 'email', 'telepon', 'alamat', 'pekerjaan', 'perusahaan', 'jabatan'];
    const detailFields = fields.filter(f => !infoFields.includes(f.key)).map(f => f.key);
    
    if (fields.length <= 5) {
      return [{ title: 'Data Diri', fields: fields.map(f => f.key) }];
    }
    
    return [
      { title: 'Informasi Dasar', fields: fields.slice(0, Math.ceil(fields.length / 2)).map(f => f.key), description: 'Data diri dan kontak' },
      { title: 'Detail Dokumen', fields: fields.slice(Math.ceil(fields.length / 2)).map(f => f.key), description: 'Detail surat dan isi' }
    ];
  })();

  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [data, setData] = useState<Record<string, unknown>>(() => {
    const init: Record<string, unknown> = {};
    fields.forEach((f) => { if (f.default != null) init[f.key] = f.default; });
    return init;
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ html: string; title: string; id?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const setField = (k: string, v: unknown) => setData((d) => ({ ...d, [k]: v }));

  const currentStepFields = defaultSteps[currentStep]?.fields || [];
  const isStepComplete = () => {
    return currentStepFields.every(fKey => {
      const field = fields.find(f => f.key === fKey);
      const value = data[fKey];
      if (!field?.required) return true;
      if (Array.isArray(value)) return value.length > 0;
      return value !== undefined && value !== null && value !== '';
    });
  };

  const handleNext = () => {
    if (isStepComplete() && currentStep < defaultSteps.length - 1) {
      setCompletedSteps(prev => new Set([...prev, currentStep]));
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStepComplete()) {
      setError('Mohon lengkapi semua field yang wajib diisi');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, template_slug: templateSlug })
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Gagal generate');
      } else {
        setResult({ html: json.document.html, title: json.document.title, id: json.document.id });
        setCompletedSteps(prev => new Set([...prev, currentStep]));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format: 'pdf' | 'docx') => {
    if (!result) return;
    try {
      const res = await fetch(`/api/export/${format}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html: result.html, filename: result.title.replace(/[^a-z0-9]/gi, '-').toLowerCase() })
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${result.title}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError('Export gagal');
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-5xl py-8 md:py-12">

        <div className="grid lg:grid-cols-5 gap-8">
          {/* Form Panel */}
          <div className="lg:col-span-3">
            <div className="card p-6 lg:p-8">
              {/* Step Indicator */}
              {defaultSteps.length > 1 && (
                <StepIndicator
                  steps={defaultSteps}
                  currentStep={currentStep}
                  completedSteps={completedSteps}
                />
              )}

              <form onSubmit={handleSubmit}>
                {/* Step Content */}
                <div className="mb-8">
                  <div className="mb-6">
                    <h2 className="text-lg font-semibold">{defaultSteps[currentStep]?.title}</h2>
                    {defaultSteps[currentStep]?.description && (
                      <p className="text-sm text-muted-foreground mt-1">{defaultSteps[currentStep].description}</p>
                    )}
                  </div>

                  <div className="space-y-5">
                    {currentStepFields.map((fKey) => {
                      const field = fields.find(f => f.key === fKey);
                      if (!field) return null;

                      return (
                        <div key={field.key}>
                          <label className="block text-sm font-medium mb-2">
                            {field.label}
                            {field.required && <span className="text-destructive ml-1">*</span>}
                          </label>
                          <FieldInput field={field} value={data[field.key]} onChange={setField} />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {error && (
                  <div className="mb-6 p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
                    {error}
                  </div>
                )}

                {/* Navigation */}
                <div className="flex items-center justify-between pt-6 border-t border-border">
                  <button
                    type="button"
                    onClick={handlePrev}
                    disabled={currentStep === 0}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Sebelumnya
                  </button>

                  {currentStep < defaultSteps.length - 1 ? (
                    <button
                      type="button"
                      onClick={handleNext}
                      disabled={!isStepComplete()}
                      className="btn-primary text-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                    >
                      Lanjut
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={loading || !isStepComplete()}
                      className="btn-primary text-sm shadow-brand disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <FileText className="w-4 h-4" />
                          Generate Dokumen
                        </>
                      )}
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>

          {/* Preview Panel */}
          <div className="lg:col-span-2">
            <div className="sticky top-24">
              <div className="card overflow-hidden">
                <div className="p-4 border-b border-border bg-muted/30">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm">Preview Dokumen</h3>
                    {result && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-success/10 text-success rounded-full text-xs font-medium">
                        <Check className="w-3 h-3" />
                        Siap export
                      </span>
                    )}
                  </div>
                </div>

                {result ? (
                  <div>
                    <div className="p-4 border-b border-border">
                      <p className="font-medium text-sm">{result.title}</p>
                      {result.id && (
                        <p className="text-xs text-muted-foreground mt-0.5">ID: {result.id}</p>
                      )}
                    </div>
                    <div className="p-4 bg-white max-h-96 overflow-y-auto">
                      <div
                        className="prose prose-sm max-w-none text-sm"
                        style={{ color: '#000', fontFamily: 'Times New Roman, serif' }}
                        dangerouslySetInnerHTML={{ __html: result.html }}
                      />
                    </div>
                    <div className="p-4 border-t border-border bg-muted/30">
                      <p className="text-xs text-muted-foreground mb-3 font-medium">Export dokumen:</p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleExport('pdf')}
                          className="flex-1 btn-primary text-sm justify-center"
                        >
                          <Download className="w-4 h-4" />
                          PDF
                        </button>
                        <button
                          onClick={() => handleExport('docx')}
                          className="flex-1 btn-secondary text-sm justify-center"
                        >
                          <Download className="w-4 h-4" />
                          DOCX
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-10 text-center">
                    <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-brand-50 flex items-center justify-center">
                      <FileText className="w-7 h-7 text-brand-400" />
                    </div>
                    <p className="text-sm font-medium text-foreground mb-1">Preview akan muncul di sini</p>
                    <p className="text-xs text-muted-foreground">Isi form lalu klik Generate</p>
                  </div>
                )}
              </div>

              {/* Tips */}
              <div className="mt-4 card p-4 bg-brand-50/50 border-brand-100">
                <p className="text-xs font-semibold text-brand-700 mb-2">Tips</p>
                <ul className="space-y-1">
                  <li className="text-xs text-brand-600">• Isi semua field wajib (*) untuk hasil terbaik</li>
                  <li className="text-xs text-brand-600">• Proses generate rata-rata kurang dari 30 detik</li>
                  <li className="text-xs text-brand-600">• Export PDF siap cetak, DOCX bisa diedit</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
