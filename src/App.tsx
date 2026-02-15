import { useState, useEffect } from 'react';
import {
    Gift, Search, Sparkles,
    ExternalLink, RefreshCw,
    Sun, Moon, ChevronRight,
    Heart, User, ShoppingBag, ArrowLeft,
    Globe, Trash2, Wallet, Settings
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getGiftRecommendations, type GiftRecommendation } from './lib/gemini';
import './App.css';

// 운영자 파트너스 설정 (환경변수에서 읽어옴)
const OPERATOR_COUPANG_ID = import.meta.env.VITE_COUPANG_AF_ID || '';
const OPERATOR_SUB_ID = import.meta.env.VITE_COUPANG_SUB_ID || 'giftgenie';

// 번역 데이터 (KR, EN, JP)
const t = {
    ko: {
        heroTitle: "GiftGenie가 추천하는\n가치 있는 선물",
        heroDesc: "AI Genie가 당신의 마음을 읽어 최적의 선물을 찾아드려요.",
        step1: "누구에게 주실 건가요?",
        step1Placeholder: "예: 가장 친한 친구, 연인..",
        step2: "AI 기술로 분석합니다.",
        step3: "AI Genie에게 힌트를 주세요.",
        step3Placeholder: "상대의 성격이나 특별한 상황을 자유롭게..",
        relation: "관계",
        budget: "예산",
        start: "AI Magic 시작하기",
        analyzing: "AI Genie가 분석 중..",
        results: "AI Genie의 추천 리스트",
        reset: "다시 물어보기",
        disclaimer: "* 이 서비스는 제휴 마케팅을 통해 운영됩니다.\n* GiftGenie는 최신 AI 기술로 선물을 엄선합니다.",
        savedTitle: "보관된 선물함",
        noSaved: "저장된 선물이 없습니다.\n지니의 추천을 저장해 보세요!",
        relations: ['친구', '연인', '가족', '동료', '기타'],
        budgets: [
            { l: '실속 (3만원↓)', v: '30000' },
            { l: '보통 (5만원대)', v: '50000' },
            { l: '프리미엄 (15만원↑)', v: '150000' }
        ],
        coupangBtn: "쿠팡 로켓배송",
        naverBtn: "네이버 최저가"
    },
    en: {
        heroTitle: "Perfect Gifts by\nGiftGenie AI",
        heroDesc: "Let GiftGenie find the best gifts with AI magic.",
        step1: "Who is the recipient?",
        step1Placeholder: "e.g. Best friend, Partner..",
        step2: "Analyzing with AI magic.",
        step3: "Give a hint to GiftGenie",
        step3Placeholder: "Hobbies, personality, or any context..",
        relation: "Relationship",
        budget: "Budget",
        start: "Start AI Magic",
        analyzing: "GiftGenie is thinking..",
        results: "GiftGenie's Picks",
        reset: "Ask Genie Again",
        disclaimer: "* Funded by affiliate commissions.\n* GiftGenie curates items using advanced AI.",
        savedTitle: "Genie's Vault",
        noSaved: "Your vault is empty.\nSave some magic ideas!",
        relations: ['Friend', 'Partner', 'Family', 'Colleague', 'Other'],
        budgets: [
            { l: 'Value ($25)', v: '30000' },
            { l: 'Regular ($40)', v: '50000' },
            { l: 'Premium ($100+)', v: '150000' }
        ],
        coupangBtn: "Coupang Global",
        naverBtn: "Price Search"
    },
    ja: {
        heroTitle: "GiftGenieのAI\n最高の贈り物",
        heroDesc: "AI Genie가 あなたの想いを読み、最適なギフトを提案します。",
        step1: "誰に贈りますか？",
        step1Placeholder: "例：親友、恋人..",
        step2: "AIテクノロジーで分析します.",
        step3: "AI Genieにヒントをください.",
        step3Placeholder: "性格や特別な状況など自由に..",
        relation: "関係",
        budget: "予算",
        start: "AIおすすめ開始",
        analyzing: "AI Genieが分析中..",
        results: "Genieのおすすめ",
        reset: "もう一度聞く",
        disclaimer: "* アフィリエ이트手数料を通じて運営されています.\n* GiftGenieはAIで厳選しています.",
        savedTitle: "お気に入り",
        noSaved: "保存된 商品이ありません.\nGenieのおすすめを保存しましょう!",
        relations: ['友達', '恋人', '家族', '同僚', 'その他'],
        budgets: [
            { l: '手軽 (¥3k)', v: '30000' },
            { l: '標準 (¥5k)', v: '50000' },
            { l: '高級 (¥15k+)', v: '150000' }
        ],
        coupangBtn: "Amazon Japan",
        naverBtn: "最安値検索"
    }
};

function App() {
    const [lang, setLang] = useState<'ko' | 'en' | 'ja'>(() => {
        if (typeof window !== 'undefined') {
            const userLang = navigator.language.toLowerCase();
            if (userLang.includes('ko')) return 'ko';
            if (userLang.includes('ja')) return 'ja';
        }
        return 'en'; // 기본값
    });
    const [activeTab, setActiveTab] = useState<'search' | 'saved' | 'my'>('search');
    const [darkMode, setDarkMode] = useState(() => {
        if (typeof window !== 'undefined') {
            const savedTheme = localStorage.getItem('theme');
            return savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches);
        }
        return false;
    });

    const [loading, setLoading] = useState(false);
    const [showResults, setShowResults] = useState(false);
    const [recommendations, setRecommendations] = useState<GiftRecommendation[]>([]);

    const [savedGifts, setSavedGifts] = useState<GiftRecommendation[]>(() => {
        const saved = localStorage.getItem('savedGifts');
        return saved ? JSON.parse(saved) : [];
    });

    const [formData, setFormData] = useState({
        receiver: '',
        relation: '친구',
        age: '20대',
        budget: '50000',
        interest: ''
    });

    const content = t[lang];

    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
        }
    }, [darkMode]);

    useEffect(() => {
        localStorage.setItem('savedGifts', JSON.stringify(savedGifts));
    }, [savedGifts]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.receiver) return;

        setLoading(true);
        setShowResults(false);

        try {
            const aiResults = await getGiftRecommendations(
                formData.receiver,
                formData.relation,
                formData.age,
                formData.budget,
                formData.interest,
                lang
            );
            setRecommendations(aiResults);
            setShowResults(true);
            window.scrollTo({ top: 0, behavior: 'auto' });
        } catch (error) {
            alert("AI 추천에 실패했습니다. API 키를 확인해주세요!");
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        setShowResults(false);
        setFormData({ ...formData, receiver: '', interest: '' });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const toggleLang = () => {
        const langs: ('ko' | 'en' | 'ja')[] = ['ko', 'en', 'ja'];
        const nextIndex = (langs.indexOf(lang) + 1) % langs.length;
        const nextLang = langs[nextIndex];
        setLang(nextLang);
        setFormData(prev => ({ ...prev, relation: t[nextLang].relations[0] }));
    };

    const toggleSave = (gift: GiftRecommendation) => {
        setSavedGifts(prev => {
            const isExist = prev.find(g => g.name === gift.name);
            if (isExist) {
                return prev.filter(g => g.name !== gift.name);
            }
            return [...prev, { ...gift, id: Date.now() }];
        });
    };

    const isSaved = (giftName: string) => savedGifts.some(g => g.name === giftName);

    // 운영자 수익형 링크 생성기
    const getCoupangLink = (keyword: string) => {
        const encoded = encodeURIComponent(keyword);
        if (lang === 'ja') {
            return `https://www.amazon.co.jp/s?k=${encoded}`;
        }

        // 운영자 ID가 설정되어 있으면 트래킹 파라미터 강제 적용
        if (OPERATOR_COUPANG_ID) {
            return `https://link.coupang.com/a/${OPERATOR_COUPANG_ID}?subid=${OPERATOR_SUB_ID}&target=https%3A%2F%2Fwww.coupang.com%2Fnp%2Fsearch%3Fq%3D${encoded}`;
        }

        return `https://www.coupang.com/np/search?q=${encoded}`;
    };

    const getNaverLink = (keyword: string) => {
        const encoded = encodeURIComponent(keyword);
        return `https://search.shopping.naver.com/search/all?query=${encoded}`;
    };

    const getCurrencyIcon = () => {
        if (lang === 'ko') return '₩';
        if (lang === 'ja') return '¥';
        return '$';
    };

    return (
        <div className="min-h-screen bg-background text-foreground transition-all duration-500 font-sans text-center">
            {/* 내비게이션 */}
            <nav className="fixed top-0 w-full z-50 px-6 py-3 flex items-center justify-between glass border-b border-border/50">
                <div className="flex items-center gap-2 cursor-pointer" onClick={() => setActiveTab('search')}>
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#9c27b0] to-primary flex items-center justify-center text-white shadow-lg overflow-hidden">
                        <img src="/logo.png" alt="GiftGenie" className="w-full h-full object-cover" onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                            (e.target as HTMLImageElement).parentElement!.innerHTML = '<div class="text-white font-bold">G</div>';
                        }} />
                    </div>
                    <span className="font-black text-xl tracking-tighter text-primary">GiftGenie</span>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setDarkMode(!darkMode)}
                        className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-secondary active-push"
                    >
                        {darkMode ? <Sun size={20} /> : <Moon size={20} />}
                    </button>
                    <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-muted-foreground border border-border">
                        <User size={20} />
                    </div>
                </div>
            </nav>

            <main className="max-w-md mx-auto min-h-screen flex flex-col pt-28 pb-32">
                <AnimatePresence mode="wait">
                    {activeTab === 'search' ? (
                        <motion.div
                            key="search"
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 1.02 }}
                        >
                            {!showResults ? (
                                <div className="px-8 flex flex-col space-y-12">
                                    <div className="flex flex-col items-center space-y-6">
                                        <motion.div
                                            initial={{ y: 20, opacity: 0 }}
                                            animate={{ y: 0, opacity: 1 }}
                                            className="w-40 h-40 rounded-[3rem] bg-black shadow-2xl overflow-hidden mt-4 border-4 border-primary/20 p-2 flex items-center justify-center"
                                        >
                                            <img
                                                src="/logo.png"
                                                alt="GiftGenie Logo"
                                                className="w-full h-full object-contain"
                                                onError={(e) => {
                                                    (e.target as HTMLImageElement).style.display = 'none';
                                                    (e.target as HTMLImageElement).parentElement!.innerHTML = '<div class="text-6xl font-black text-primary">G</div>';
                                                }}
                                            />
                                        </motion.div>
                                        <div className="space-y-3">
                                            <h1 className="text-4xl font-black leading-tight tracking-tight whitespace-pre-line">
                                                {content.heroTitle.split('\n').map((line, i) => (
                                                    <span key={i}>
                                                        {line.includes('GiftGenie') ? <span className="text-primary">{line}</span> : line}
                                                        {i === 0 && <br />}
                                                    </span>
                                                ))}
                                            </h1>
                                            <p className="text-muted-foreground font-semibold text-sm opacity-80">{content.heroDesc}</p>
                                        </div>
                                    </div>

                                    <form onSubmit={handleSubmit} className="space-y-16 pt-8">
                                        <div className="space-y-6">
                                            <div className="flex items-center justify-center gap-3">
                                                <span className="text-[10px] font-black uppercase tracking-[0.2em] bg-primary/10 text-primary px-3 py-1 rounded-full">Step 01</span>
                                                <button type="button" onClick={toggleLang} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary border border-border active-push">
                                                    <Globe size={12} className="text-primary" />
                                                    <span className="text-[10px] font-bold uppercase">{lang.toUpperCase()}</span>
                                                </button>
                                            </div>
                                            <h2 className="text-2xl font-black">{content.step1}</h2>
                                            <input
                                                type="text"
                                                className="w-full bg-secondary/50 dark:bg-card border-none focus:ring-4 focus:ring-primary/20 rounded-[2.5rem] py-6 px-8 text-xl font-bold outline-none text-center shadow-inner"
                                                placeholder={content.step1Placeholder}
                                                value={formData.receiver}
                                                onChange={(e) => setFormData({ ...formData, receiver: e.target.value })}
                                                required
                                            />
                                        </div>

                                        <div className="space-y-8">
                                            <span className="text-[10px] font-black uppercase tracking-[0.2em] bg-primary/10 text-primary px-3 py-1 rounded-full inline-block">Step 02</span>
                                            <h2 className="text-2xl font-black">{content.step2}</h2>
                                            <div className="space-y-8">
                                                <div>
                                                    <p className="text-sm font-black text-muted-foreground/60 mb-5 uppercase tracking-wider">{content.relation}</p>
                                                    <div className="flex flex-wrap justify-center gap-3">
                                                        {content.relations.map(r => (
                                                            <button key={r} type="button" onClick={() => setFormData({ ...formData, relation: r })}
                                                                className={`px-7 py-3.5 rounded-full text-sm font-black transition-all active-push ${formData.relation === r ? 'bg-black text-white dark:bg-white dark:text-black shadow-xl scale-110 ring-4 ring-primary/30' : 'bg-secondary text-muted-foreground'}`}>
                                                                {r}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                                <div>
                                                    <p className="text-sm font-black text-muted-foreground/60 mb-5 uppercase tracking-wider">{content.budget}</p>
                                                    <div className="flex flex-wrap justify-center gap-3">
                                                        {content.budgets.map(b => (
                                                            <button key={b.v} type="button" onClick={() => setFormData({ ...formData, budget: b.v })}
                                                                className={`px-7 py-3.5 rounded-full text-sm font-black transition-all active-push ${formData.budget === b.v ? 'bg-primary text-white shadow-xl scale-110 ring-4 ring-primary/50' : 'bg-secondary text-muted-foreground'}`}>
                                                                {b.l}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-6">
                                            <span className="text-[10px] font-black uppercase tracking-[0.2em] bg-primary/10 text-primary px-3 py-1 rounded-full inline-block">Step 03</span>
                                            <h2 className="text-2xl font-black">{content.step3}</h2>
                                            <textarea
                                                className="w-full bg-secondary/50 dark:bg-card rounded-[3rem] p-8 text-base font-bold outline-none border-none focus:ring-4 focus:ring-primary/20 transition-all h-36 text-center shadow-inner"
                                                placeholder={content.step3Placeholder}
                                                value={formData.interest}
                                                onChange={(e) => setFormData({ ...formData, interest: e.target.value })}
                                            />
                                        </div>

                                        <div className="pt-6 pb-20">
                                            <button type="submit" className="w-full bg-gradient-to-r from-primary to-[#ff8fab] text-white rounded-full py-7 font-black text-xl shadow-2xl active-push flex items-center justify-center gap-3" disabled={loading}>
                                                {loading ? <div className="flex items-center gap-4"><div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin" /><span>{content.analyzing}</span></div> : <>{content.start} <Sparkles size={22} /></>}
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            ) : (
                                <div className="px-6 space-y-12">
                                    <div className="flex flex-col items-center gap-4 mb-2">
                                        <button onClick={() => setShowResults(false)} className="w-14 h-14 rounded-full bg-secondary flex items-center justify-center active-push"><ArrowLeft size={24} /></button>
                                        <h2 className="text-3xl font-black tracking-tight">{content.results}</h2>
                                    </div>
                                    <div className="space-y-10">
                                        {recommendations.map((gift, idx) => (
                                            <motion.div key={idx} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: idx * 0.1 }} className="bg-card rounded-[4rem] p-10 border border-border shadow-xl relative group overflow-hidden">
                                                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16" />
                                                <button onClick={() => toggleSave(gift)} className="absolute top-8 right-8 w-12 h-12 rounded-full bg-white dark:bg-black shadow-md flex items-center justify-center active-push z-10">
                                                    <Heart size={20} className={isSaved(gift.name) ? 'fill-primary text-primary' : 'text-gray-300'} />
                                                </button>
                                                <div className="flex flex-col items-center space-y-8 relative z-0">
                                                    <div className="w-28 h-28 bg-white dark:bg-black rounded-full flex items-center justify-center text-6xl shadow-inner group-hover:scale-110 transition-transform duration-500">{gift.imageKeyword}</div>
                                                    <div className="flex flex-wrap justify-center gap-2">
                                                        {gift.tags?.slice(0, 3).map(tag => <span key={tag} className="px-5 py-2 bg-secondary text-muted-foreground text-[10px] font-black rounded-full uppercase italic">#{tag}</span>)}
                                                    </div>
                                                    <div className="space-y-3"><h3 className="text-2xl font-black leading-tight">{gift.name}</h3><p className="text-primary font-black text-2xl">{getCurrencyIcon()}{gift.price}</p></div>
                                                    <p className="text-muted-foreground text-sm font-bold opacity-80 leading-relaxed px-2">{gift.reason}</p>
                                                    <div className="flex flex-col w-full gap-3 pt-4">
                                                        <a href={getNaverLink(gift.name)} target="_blank" rel="noreferrer" className="w-full bg-[#03C75A] text-white py-5 rounded-full text-sm font-black active-push shadow-lg flex items-center justify-center gap-2">
                                                            <Search size={16} /> {content.naverBtn}
                                                        </a>
                                                        <a href={getCoupangLink(gift.name)} target="_blank" rel="noreferrer" className="w-full bg-primary text-white py-5 rounded-full text-sm font-black active-push shadow-lg flex items-center justify-center gap-2">
                                                            <ShoppingBag size={16} /> {content.coupangBtn}
                                                        </a>
                                                    </div>
                                                </div>
                                            </motion.div>
                                        ))}
                                    </div>
                                    <button onClick={handleReset} className="w-full py-8 text-muted-foreground font-black active-push underline">{content.reset}</button>

                                    <div className="p-8 bg-secondary/30 dark:bg-card rounded-[3rem] border border-border/50 mb-12">
                                        <p className="text-[10px] font-bold text-muted-foreground/60 leading-relaxed italic whitespace-pre-line">
                                            {content.disclaimer}
                                        </p>
                                        {OPERATOR_COUPANG_ID && (
                                            <p className="mt-4 text-[9px] font-medium text-primary/60 leading-relaxed">
                                                이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    ) : activeTab === 'saved' ? (
                        <motion.div key="saved" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="px-6 space-y-10">
                            <h2 className="text-3xl font-black">{content.savedTitle}</h2>
                            {savedGifts.length === 0 ? (
                                <div className="py-20 space-y-6 opacity-40">
                                    <div className="w-24 h-24 rounded-full bg-secondary flex items-center justify-center mx-auto">
                                        <Heart size={48} className="text-muted-foreground" />
                                    </div>
                                    <p className="font-bold whitespace-pre-line leading-relaxed">{content.noSaved}</p>
                                </div>
                            ) : (
                                <div className="space-y-6">
                                    {savedGifts.map((gift, idx) => (
                                        <motion.div key={idx} className="bg-card rounded-[2.5rem] p-6 border border-border shadow-md relative text-left flex gap-5 items-center">
                                            <div className="w-16 h-16 bg-secondary rounded-2xl flex items-center justify-center text-3xl shrink-0">{gift.imageKeyword}</div>
                                            <div className="flex-1 min-w-0">
                                                <h3 className="font-black text-base truncate">{gift.name}</h3>
                                                <p className="text-primary font-black text-sm">{getCurrencyIcon()}{gift.price}</p>
                                            </div>
                                            <div className="flex gap-2">
                                                <a href={getCoupangLink(gift.name)} target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center active-push">
                                                    <ShoppingBag size={18} />
                                                </a>
                                                <button onClick={() => toggleSave(gift)} className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-900/20 text-red-500 flex items-center justify-center active-push">
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            )}
                        </motion.div>
                    ) : (
                        <motion.div key="my" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="px-8 py-12">
                            <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-primary/20">
                                <User size={48} className="text-primary" />
                            </div>
                            <h2 className="text-2xl font-black mb-2">My Genie</h2>
                            <p className="text-muted-foreground font-medium mb-10 text-sm">진희(Genie)와 함께하는 스마트한 선물 쇼핑</p>

                            <div className="space-y-6">
                                {/* 설정 그룹 1 */}
                                <div className="bg-secondary/50 rounded-[2.5rem] p-8 space-y-6">
                                    <div className="flex justify-between items-center text-left">
                                        <span className="font-bold text-sm">다크 모드</span>
                                        <button onClick={() => setDarkMode(!darkMode)} className="w-14 h-8 bg-primary rounded-full relative transition-all active-push shadow-lg">
                                            <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all shadow-sm ${darkMode ? 'right-1' : 'left-1'}`} />
                                        </button>
                                    </div>
                                    <div className="h-[1px] bg-border/50" />
                                    <div className="flex justify-between items-center text-left">
                                        <span className="font-bold text-sm">언어 설정 (Language)</span>
                                        <button onClick={toggleLang} className="font-black text-primary text-xs uppercase bg-white dark:bg-black px-4 py-2 rounded-full shadow-sm">{lang}</button>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-12 opacity-30">
                                <span className="text-[10px] font-black uppercase tracking-[0.3em]">Built with GiftGenie AI</span>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>

            {/* 하단 탭 바 */}
            <footer className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-sm z-50 glass border border-white/20 rounded-full shadow-2xl overflow-hidden pb-safe">
                <div className="h-20 flex items-center justify-around px-8">
                    <button onClick={() => setActiveTab('search')} className={`flex flex-col items-center gap-1.5 transition-all ${activeTab === 'search' ? 'text-primary scale-110' : 'text-muted-foreground opacity-30 active-push'}`}>
                        <Search size={22} strokeWidth={activeTab === 'search' ? 3 : 2} />
                        <span className="text-[9px] font-black uppercase tracking-widest">Genie</span>
                    </button>
                    <button onClick={() => setActiveTab('saved')} className={`flex flex-col items-center gap-1.5 transition-all ${activeTab === 'saved' ? 'text-primary scale-110' : 'text-muted-foreground opacity-30 active-push'}`}>
                        <div className="relative">
                            <Heart size={22} strokeWidth={activeTab === 'saved' ? 3 : 2} />
                            {savedGifts.length > 0 && <div className="absolute -top-1 -right-2 bg-primary text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full ring-2 ring-white dark:ring-black scale-90">{savedGifts.length}</div>}
                        </div>
                        <span className="text-[9px] font-black uppercase tracking-widest">Saved</span>
                    </button>
                    <button onClick={() => setActiveTab('my')} className={`flex flex-col items-center gap-1.5 transition-all ${activeTab === 'my' ? 'text-primary scale-110' : 'text-muted-foreground opacity-30 active-push'}`}>
                        <User size={22} strokeWidth={activeTab === 'my' ? 3 : 2} />
                        <span className="text-[9px] font-black uppercase tracking-widest">My</span>
                    </button>
                </div>
            </footer>
        </div>
    );
}

export default App;
