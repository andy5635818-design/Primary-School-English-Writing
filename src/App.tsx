import React, { useState, useRef } from 'react';
import { BookOpen, Sparkles, Loader2, PenTool, CheckCircle, Settings, X, Save, MessageCircle, Download } from 'lucide-react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import html2canvas from 'html2canvas';
import { GenerateStoryResponse, EvaluateWritingResponse } from './types';

export default function App() {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [deepseekKey, setDeepseekKey] = useState(() => localStorage.getItem('deepseekKey') || '');
  const [testStatusDeepSeek, setTestStatusDeepSeek] = useState<'idle'|'testing'|'success'|'error'>('idle');
  const [testMsgDeepSeek, setTestMsgDeepSeek] = useState('');
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);

  const [grade, setGrade] = useState('3');
  const [wordsInput, setWordsInput] = useState('');
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [chineseStory, setChineseStory] = useState('');
  
  const [studentStory, setStudentStory] = useState('');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [score, setScore] = useState<string>('');
  const [articleCompletion, setArticleCompletion] = useState<string>('');
  const [wordCompletion, setWordCompletion] = useState<string>('');
  const [isExporting, setIsExporting] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);
  
  const [error, setError] = useState('');
  
  const handleGenerateStory = async () => {
    setError('');
    const words = wordsInput.split(/[,，\s]+/).filter(w => w.trim().length > 0);
    if (words.length === 0) {
      setError("请先在输入框中填写一些英文单词 (Please enter some vocabulary words first).");
      return;
    }
    
    setIsGenerating(true);
    setChineseStory('');
    setFeedback('');
    setStudentStory('');
    
    try {
      const customKey = deepseekKey;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customKey) headers['x-api-key'] = customKey;

      const response = await fetch('/api/generate-story', {
        method: 'POST',
        headers,
        body: JSON.stringify({ grade, words }),
      });
      
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate story');
      }
      
      if (data.chineseStory) {
        setChineseStory(data.chineseStory);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || '生成故事失败，请稍后重试。 (Failed to generate story. Please try again.)');
    } finally {
      setIsGenerating(false);
    }
  };
  
  const handleEvaluate = async () => {
    setError('');
    if (!studentStory.trim()) {
      setError("请先在右侧写出你的英文故事 (Please write your English story before submitting).");
      return;
    }
    
    const words = wordsInput.split(/[,，\s]+/).filter(w => w.trim().length > 0);
    
    setIsEvaluating(true);
    try {
      const customKey = deepseekKey;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customKey) headers['x-api-key'] = customKey;

      const response = await fetch('/api/evaluate-writing', {
        method: 'POST',
        headers,
        body: JSON.stringify({ grade, words, chineseStory, studentStory }),
      });
      
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to evaluate writing');
      }
      
      if (data.feedback) {
        setFeedback(data.feedback);
        if (data.score) {
          setScore(data.score);
        } else {
          setScore('');
        }
        if (data.articleCompletion) setArticleCompletion(data.articleCompletion);
        else setArticleCompletion('');
        if (data.wordCompletion) setWordCompletion(data.wordCompletion);
        else setWordCompletion('');
        setIsFeedbackOpen(true);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || '提交评估失败，请稍后重试。 (Failed to evaluate writing. Please try again.)');
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleSaveSettings = () => {
    localStorage.setItem('deepseekKey', deepseekKey);
    setIsSettingsOpen(false);
  };

  const handleExport = async () => {
    if (!exportRef.current) return;
    setIsExporting(true);
    try {
      const canvas = await html2canvas(exportRef.current, {
        scale: 2,
        backgroundColor: '#FDFBF7',
        useCORS: true
      });
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `english_practice_report_grade${grade}.png`;
      a.click();
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const testConnection = async (key: string) => {
    if (!key) return;
    const setStatus = setTestStatusDeepSeek;
    const setMsg = setTestMsgDeepSeek;
    
    setStatus('testing');
    setMsg('');
    
    try {
      const res = await fetch('/api/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: key })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setStatus('success');
        setMsg('Connection successful!');
      } else {
        throw new Error(data.error || 'Failed to connect');
      }
    } catch (err: any) {
      setStatus('error');
      setMsg(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7] p-6 md:p-12 font-sans text-[#434B3E]">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="text-center space-y-4 relative">
          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="absolute top-0 right-0 p-3 text-slate-400 hover:text-[#7C9070] bg-white rounded-full shadow-sm border border-slate-100 transition-colors"
            title="Settings"
          >
            <Settings size={20} />
          </button>
          <div className="inline-flex items-center justify-center w-16 h-16 bg-[#7C9070] rounded-2xl text-white mb-2 shadow-sm">
            <BookOpen size={32} />
          </div>
          <h1 className="text-4xl font-bold text-[#5A6354] tracking-tight">English Writing Assistant</h1>
          <p className="text-lg text-[#9A9E94] max-w-2xl mx-auto">
            Input a list of English vocabulary words, and we'll generate a fun Chinese story that incorporates their meanings. Practice your English writing by translating the story!
          </p>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2 shadow-sm">
            <span className="font-bold text-xl">⚠️</span>
            <span className="font-medium">{error}</span>
          </div>
        )}

        {/* Configuration Section */}
        <div className="bg-white p-6 md:p-8 rounded-[32px] shadow-sm border border-[#E8E1D5] space-y-6 flex flex-col">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Left Column: Grade & Provider */}
            <div className="space-y-6">
              {/* Grade Selection */}
              <div className="space-y-4">
                <label className="text-xs uppercase tracking-[0.2em] text-[#9A9E94] font-bold flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D69E7E]"></span>
                  Student Grade Level
                </label>
                <div className="flex flex-wrap gap-2">
                  {['1', '2', '3', '4', '5', '6'].map(g => (
                    <button
                      key={g}
                      onClick={() => setGrade(g)}
                      className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                        grade === g 
                          ? 'bg-[#7C9070] text-white shadow-sm' 
                          : 'bg-[#F5F2ED] text-[#434B3E] hover:bg-[#FDFBF7] border border-[#E8E1D5]'
                      }`}
                    >
                      Grade {g}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Vocabulary Input */}
            <div className="space-y-4">
              <label className="text-xs uppercase tracking-[0.2em] text-[#9A9E94] font-bold flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D69E7E]"></span>
                Vocabulary Words
              </label>
              <textarea
                value={wordsInput}
                onChange={(e) => setWordsInput(e.target.value)}
                placeholder="e.g. apple, tree, friend, happy"
                className="w-full p-4 rounded-2xl border border-[#E8E1D5] focus:outline-none focus:ring-2 focus:ring-[#7C9070]/30 resize-none h-full min-h-[120px] bg-[#FDFBF7] text-[#434B3E] placeholder-[#D1CDC3]"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-[#E8E1D5]">
            <button
              onClick={handleGenerateStory}
              disabled={isGenerating}
              className="flex items-center gap-2 px-8 py-3 bg-[#7C9070] hover:bg-[#6a7c60] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-2xl shadow-lg shadow-[#7C9070]/20 transition-transform hover:scale-[1.02]"
            >
              {isGenerating ? <Loader2 className="animate-spin" size={20} /> : <Sparkles size={20} />}
              Generate Chinese Story
            </button>
          </div>
        </div>

        {/* Story & Writing Workspace */}
        {chineseStory && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Chinese Story Prompt */}
            <div className="bg-white p-6 md:p-8 rounded-[32px] border border-[#E8E1D5] shadow-sm flex flex-col h-full">
              <h2 className="text-xs uppercase tracking-[0.2em] text-[#9A9E94] font-bold mb-6 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#7C9070]"></span>
                中文故事 Chinese Story
              </h2>
              <div className="prose max-w-none text-lg leading-relaxed text-[#5A6354] whitespace-pre-wrap">
                {chineseStory}
              </div>
            </div>

            {/* Student English Writing Area */}
            <div className="bg-white rounded-[32px] border border-[#E8E1D5] shadow-sm relative flex flex-col overflow-hidden h-full">
              <div className="absolute top-8 left-[-1px] w-1 h-12 bg-[#7C9070] rounded-r-full"></div>
              <div className="p-6 md:p-8 flex-1 flex flex-col">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold text-[#5A6354]">开始你的英文创作</h2>
                </div>
                <textarea
                  value={studentStory}
                  onChange={(e) => setStudentStory(e.target.value)}
                  onPaste={(e) => e.preventDefault()}
                  onDrop={(e) => e.preventDefault()}
                  onCopy={(e) => e.preventDefault()}
                  placeholder="Write your English translation here... Remember to use all your vocabulary words! (Pasting is disabled)"
                  className="flex-1 w-full min-h-[240px] bg-transparent border-none focus:outline-none focus:ring-0 text-lg leading-loose resize-none placeholder-[#D1CDC3] text-[#434B3E]"
                  spellCheck="false"
                />
              </div>
              <div className="p-6 bg-[#FDFBF7] border-t border-[#E8E1D5] flex justify-between items-center">
                {feedback ? (
                  <button
                    onClick={() => setIsFeedbackOpen(true)}
                    className="flex items-center gap-2 px-6 py-3 bg-[#E5D3B3] text-[#8C7B5B] hover:bg-[#d8c39e] font-bold rounded-2xl transition-colors shadow-sm"
                  >
                    <MessageCircle size={20} />
                    查看小贴士 View Feedback
                  </button>
                ) : <div />}
                <button
                  onClick={handleEvaluate}
                  disabled={isEvaluating}
                  className="flex items-center gap-2 px-8 py-3 bg-[#7C9070] hover:bg-[#6a7c60] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-2xl shadow-lg shadow-[#7C9070]/20 transition-transform hover:scale-[1.02]"
                >
                  {isEvaluating ? <Loader2 className="animate-spin" size={20} /> : <CheckCircle size={20} />}
                  提交作品 Submit
                </button>
              </div>
            </div>
            
          </div>
        )}
      </div>

      {/* Feedback Modal */}
      {isFeedbackOpen && feedback && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#FDFBF7] rounded-[32px] shadow-2xl border border-[#E8E1D5] max-w-3xl w-full max-h-[85vh] flex flex-col animate-in zoom-in-95">
            <div className="flex items-center justify-between p-6 border-b border-[#E8E1D5]">
              <h2 className="text-2xl font-bold text-[#8C7B5B] flex items-center gap-3">
                <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm">
                  <Sparkles size={20} className="text-[#8C7B5B]" />
                </div>
                小贴士 (Tips & Feedback)
              </h2>
              <div className="flex items-center gap-2">
                <button 
                  onClick={handleExport} 
                  disabled={isExporting}
                  className="flex items-center gap-2 px-4 py-2 bg-[#7C9070] text-white hover:bg-[#6a7c60] disabled:opacity-50 font-bold rounded-xl transition-colors shadow-sm text-sm"
                >
                  {isExporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                  导出报告 Export
                </button>
                <button onClick={() => setIsFeedbackOpen(false)} className="text-[#9A9E94] hover:text-[#434B3E] transition-colors p-2 rounded-full hover:bg-slate-100">
                  <X size={24} />
                </button>
              </div>
            </div>
            
            <div className="p-8 overflow-y-auto">
              <div ref={exportRef} className="bg-[#FDFBF7] p-4 rounded-2xl">
                <div className="mb-6 pb-6 border-b border-[#E8E1D5] flex flex-wrap gap-4 items-center">
                  <div className="bg-[#E5D3B3]/30 px-4 py-2 rounded-xl border border-[#E5D3B3] flex items-center gap-2">
                    <span className="text-[#8C7B5B] font-bold">年级:</span>
                    <span className="text-[#5A6354] font-medium">{grade} 年级</span>
                  </div>
                  {score && (
                    <div className="bg-red-50 px-5 py-2 rounded-xl border border-red-200 flex items-center gap-2 shadow-sm">
                      <span className="text-red-700 font-bold text-xl">总评分:</span>
                      <span className="text-red-600 font-black text-2xl">{score} 分</span>
                    </div>
                  )}
                  {articleCompletion && (
                    <div className="bg-blue-50 px-4 py-2 rounded-xl border border-blue-200 flex items-center gap-2 shadow-sm">
                      <span className="text-blue-700 font-bold">文章完成度:</span>
                      <span className="text-blue-600 font-black">{articleCompletion}</span>
                    </div>
                  )}
                  {wordCompletion && (
                    <div className="bg-green-50 px-4 py-2 rounded-xl border border-green-200 flex items-center gap-2 shadow-sm">
                      <span className="text-green-700 font-bold">单词完成度:</span>
                      <span className="text-green-600 font-black">{wordCompletion}</span>
                    </div>
                  )}
                  <div className="bg-[#E5D3B3]/30 px-4 py-2 rounded-xl border border-[#E5D3B3] flex items-center gap-2">
                    <span className="text-[#8C7B5B] font-bold">练习单词:</span>
                    <span className="text-[#5A6354] font-medium">{wordsInput || '未指定'}</span>
                  </div>
                </div>
                <div className="prose max-w-none text-[#5A6354] prose-headings:text-[#8C7B5B] prose-strong:text-[#7C9070] prose-li:marker:text-[#8C7B5B] text-lg leading-relaxed">
                  <Markdown 
                    remarkPlugins={[remarkGfm]}
                    components={{
                      del: ({node, ...props}) => <del className="text-red-600 line-through decoration-red-600 font-bold" {...props} />
                    }}
                  >
                    {feedback}
                  </Markdown>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] shadow-xl border border-[#E8E1D5] max-w-lg w-full overflow-hidden animate-in zoom-in-95">
            <div className="flex items-center justify-between p-6 border-b border-[#E8E1D5]">
              <h2 className="text-xl font-bold text-[#5A6354] flex items-center gap-2">
                <Settings size={24} className="text-[#7C9070]" />
                API Settings
              </h2>
              <button onClick={() => setIsSettingsOpen(false)} className="text-[#9A9E94] hover:text-[#434B3E]">
                <X size={24} />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {/* DeepSeek Key */}
              <div className="space-y-3">
                <label className="text-sm font-bold text-[#434B3E] block">DeepSeek API Key</label>
                <div className="flex gap-2">
                  <input 
                    type="password"
                    value={deepseekKey}
                    onChange={(e) => setDeepseekKey(e.target.value)}
                    placeholder="Enter your DeepSeek API Key"
                    className="flex-1 p-3 rounded-xl border border-[#E8E1D5] focus:outline-none focus:ring-2 focus:ring-[#7C9070]/30 bg-[#FDFBF7]"
                  />
                  <button 
                    onClick={() => testConnection(deepseekKey)}
                    disabled={testStatusDeepSeek === 'testing' || !deepseekKey}
                    className="px-4 py-2 bg-[#F5F2ED] text-[#5A6354] rounded-xl font-medium hover:bg-[#E8E1D5] transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {testStatusDeepSeek === 'testing' && <Loader2 size={16} className="animate-spin" />}
                    Test
                  </button>
                </div>
                {testMsgDeepSeek && (
                  <p className={`text-sm ${testStatusDeepSeek === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                    {testMsgDeepSeek}
                  </p>
                )}
              </div>
              
              <div className="pt-4 flex justify-end">
                <button 
                  onClick={handleSaveSettings}
                  className="px-6 py-3 bg-[#7C9070] text-white rounded-xl font-medium shadow-sm hover:bg-[#6A7C5F] transition-colors flex items-center gap-2"
                >
                  <Save size={20} />
                  Save Settings
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
