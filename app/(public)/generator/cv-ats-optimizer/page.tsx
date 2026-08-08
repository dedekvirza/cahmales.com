'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileText, Download, AlertCircle, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function CVATSOptimizerPage() {
  const [formData, setFormData] = useState<any>({
    full_name: '', email: '', phone: '', location: '',
    linkedin: '', portfolio: '', summary: '',
    experience: [], education: [], skills: [], certifications: [],
    target_position: '', job_description: '', cv_file: null
  });

  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSkillsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const skills = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
    setFormData(prev => ({ ...prev, skills }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setFormData(prev => ({ ...prev, cv_file: e.target.files![0] }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/generate/cv-optimizer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Generation failed');
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error generating CV');
    } finally {
      setLoading(false);
    }
  };

  const exportDocument = async (format: 'pdf' | 'docx') => {
    if (!result?.document_id) return;
    try {
      const response = await fetch(`/api/export/${format}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          document_id: result.document_id,
          content: result.optimized_cv_html,
          filename: `CV-${formData.full_name.replace(/\s+/g, '-')}-${result.ats_score}`
        })
      });
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `CV-Optimized.${format}`;
        a.click();
      }
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getSuggestionIcon = (priority: string) => {
    return priority === 'high' ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">CV ATS Optimizer Pro</h1>
          <p className="text-lg text-slate-600">Optimalkan CV Anda untuk lolos sistem ATS dengan skor detail</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form Section */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle>Profil & CV</CardTitle>
                <CardDescription>Lengkapi data pribadi Anda</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <Input
                    placeholder="Nama Lengkap"
                    name="full_name"
                    value={formData.full_name}
                    onChange={handleInputChange}
                    required
                  />
                  <Input
                    type="email"
                    placeholder="Email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    required
                  />
                  <Input
                    type="tel"
                    placeholder="No. Telepon"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    required
                  />
                  <Input
                    placeholder="Domisili"
                    name="location"
                    value={formData.location}
                    onChange={handleInputChange}
                    required
                  />
                  <Input
                    type="url"
                    placeholder="LinkedIn URL (opsional)"
                    name="linkedin"
                    value={formData.linkedin}
                    onChange={handleInputChange}
                  />
                  <Input
                    placeholder="Keahlian (pisahkan dengan koma)"
                    value={formData.skills.join(', ')}
                    onChange={handleSkillsChange}
                    required
                  />
                  <Input
                    placeholder="Posisi yang Dilamar"
                    name="target_position"
                    value={formData.target_position}
                    onChange={handleInputChange}
                    required
                  />
                  <Textarea
                    placeholder="Job Description (paste dari lowongan)"
                    name="job_description"
                    value={formData.job_description}
                    onChange={handleInputChange}
                    required
                    rows={5}
                  />
                  <div>
                    <label className="text-sm font-medium">Upload CV (opsional)</label>
                    <input type="file" accept=".pdf,.docx,.txt" onChange={handleFileChange} className="w-full mt-1" />
                  </div>
                  {error && (
                    <Alert variant="destructive">
                      <AlertCircle className="w-4 h-4" />
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}
                  <Button type="submit" disabled={loading} className="w-full">
                    {loading ? 'Menganalisis...' : 'Analisis CV'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Results Section */}
          <div className="lg:col-span-2">
            {result ? (
              <Tabs defaultValue="score" className="space-y-4">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="score">Skor ATS</TabsTrigger>
                  <TabsTrigger value="keywords">Keywords</TabsTrigger>
                  <TabsTrigger value="preview">Preview</TabsTrigger>
                </TabsList>

                {/* Score Tab */}
                <TabsContent value="score">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span>ATS Score</span>
                        <span className={`text-4xl font-bold ${getScoreColor(result.ats_score)}`}>
                          {result.ats_score}%
                        </span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {Object.entries(result.category_scores || {}).map(([cat, score]: [string, any]) => (
                        <div key={cat}>
                          <div className="flex justify-between mb-2">
                            <span className="text-sm font-medium capitalize">{cat.replace(/_/g, ' ')}</span>
                            <span className="text-sm font-bold">{score}/20</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-blue-600 h-2 rounded-full"
                              style={{ width: `${(score / 20) * 100}%` }}
                            />
                          </div>
                        </div>
                      ))}
                      <div className="pt-4 flex gap-2">
                        <Button onClick={() => exportDocument('pdf')} variant="outline" size="sm">
                          <Download className="w-4 h-4 mr-2" />
                          PDF
                        </Button>
                        <Button onClick={() => exportDocument('docx')} variant="outline" size="sm">
                          <Download className="w-4 h-4 mr-2" />
                          DOCX
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Keywords Tab */}
                <TabsContent value="keywords">
                  <Card>
                    <CardHeader>
                      <CardTitle>Keyword Analysis</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <h3 className="font-semibold mb-2 text-green-700">✓ Keywords Ditemukan</h3>
                        <div className="flex flex-wrap gap-2">
                          {(result.matched_keywords || []).map((kw: string) => (
                            <Badge key={kw} variant="secondary">{kw}</Badge>
                          ))}
                        </div>
                      </div>
                      <div>
                        <h3 className="font-semibold mb-2 text-red-700">✗ Keywords Kurang</h3>
                        <div className="flex flex-wrap gap-2">
                          {(result.missing_keywords || []).map((kw: string) => (
                            <Badge key={kw} variant="destructive">{kw}</Badge>
                          ))}
                        </div>
                      </div>
                      <div>
                        <h3 className="font-semibold mb-2">Saran Perbaikan</h3>
                        <ul className="space-y-2">
                          {(result.suggestions || []).map((s: any, i: number) => (
                            <li key={i} className="flex gap-2 text-sm">
                              {getSuggestionIcon(s.priority)}
                              <span>{s.text}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Preview Tab */}
                <TabsContent value="preview">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <FileText className="w-5 h-5" />
                        CV Teroptimasi
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div
                        className="prose max-w-none bg-white p-6 rounded border border-gray-200"
                        dangerouslySetInnerHTML={{ __html: result.optimized_cv_html }}
                      />
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            ) : (
              <Card>
                <CardContent className="pt-12 pb-12 text-center">
                  <FileText className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <p className="text-gray-500">Isi form di sebelah untuk memulai analisis ATS</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
