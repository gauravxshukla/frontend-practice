import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createBrowserRouter, Link, Navigate, Outlet, RouterProvider, useLocation } from 'react-router';
import { Keyboard, Menu, Moon, PanelLeft, Search, Sun, SunMoon } from 'lucide-react';
import CatalogPage from '../features/catalog/CatalogPage';
import QuizIndex from '../features/quiz/QuizIndex';
import QuizDeckPage from '../features/quiz/QuizDeckPage';
import NotesPage from '../features/notes/NotesPage';
import TopicPage from '../features/topic/TopicPage';
import CommandPalette from '../features/palette/CommandPalette';
import KeyboardShortcuts from '../features/shortcuts/KeyboardShortcuts';
import { buildIndex, type PaletteAction, type PaletteItem } from '../features/palette/paletteIndex';
import { ConfirmProvider } from '../components/overlay/ConfirmProvider';
import { ToastProvider } from '../components/overlay/ToastProvider';
import { BrandMark } from '../components/BrandMark';
import { SECTION_ICONS, TRACK_ICONS } from '../lib/icons';
import TooltipLayer from '../components/overlay/TooltipLayer';
import { isTyping } from '../lib/platform';
import { recordVisit } from '../lib/recent';
import { backendBlogsUrl, blogUrl, legacyRedirect, notesUrl, parseRoute, quizUrl } from '../lib/routes';
import { keysFor, type ShortcutContext } from '../lib/shortcuts';
import { setThemeMode } from '../lib/theme';
import { MOBILE_QUERY, useMediaQuery } from '../lib/useMediaQuery';
import { usePersistentState } from '../lib/usePersistentState';
import { OpenSearchContext } from './openSearch';
import Sidebar from './Sidebar';
import './layout.css';

// Sandpack is heavy; only load it when a question is opened.
const BlogPage = lazy(() => import('../features/blog/BlogPage'));
const BackendBlogsPage = lazy(() => import('../features/backendBlogs/BackendBlogsPage'));
const QuestionPage = lazy(() => import('../features/workspace/QuestionPage'));

/** Before you type: the three tracks, then Quiz and Notes. */
function jumpToItems(actions: PaletteAction[]): PaletteItem[] {
  const tracks = buildIndex().filter((i) => ['t:js', 't:dsa', 't:machine-coding'].includes(i.id));
  return [
    ...tracks.map((t): PaletteAction => ({ ...t, kind: 'action', icon: TRACK_ICONS[t.id.slice(2)] })),
    ...actions.filter((a) => a.id === 'a:go-quiz' || a.id === 'a:go-notes' || a.id === 'a:go-blog' || a.id === 'a:go-backend-blogs'),
  ];
}

function shortcutContext(pathname: string): ShortcutContext {
  const route = parseRoute(pathname);
  if (route.kind !== 'question') return 'browse';
  const { type } = route.question;
  return type === 'react' || type === 'vanilla' ? 'machine-coding' : 'code';
}

/** Tracks, topics and questions: `/dsa`, `/dsa/topics/trees`, `/dsa/two-sum`, `/react/x/native`. */
function ContentRoute() {
  const route = parseRoute(useLocation().pathname);
  if (route.kind === 'group') return <TopicPage group={route.group} />;
  return <QuestionPage />;
}

/** Old `/q/…` and `/topics/…` links. */
function LegacyRedirect() {
  const { pathname, search } = useLocation();
  return <Navigate to={legacyRedirect(pathname, search) ?? '/'} replace />;
}

function Layout() {
  const { pathname } = useLocation();
  // Question pages want room for the editor, so they keep their own sidebar
  // preference (collapsed to the rail by default); browse pages keep theirs.
  const inWorkspace = parseRoute(pathname).kind === 'question';
  const [browseCollapsed, setBrowseCollapsed] = usePersistentState('fp:sidebar:collapsed', false);
  const [workspaceCollapsed, setWorkspaceCollapsed] = usePersistentState('fp:sidebar:collapsedWorkspace', true);
  const collapsed = inWorkspace ? workspaceCollapsed : browseCollapsed;
  const setCollapsed = inWorkspace ? setWorkspaceCollapsed : setBrowseCollapsed;
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobile = useMediaQuery(MOBILE_QUERY);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  // Whether the next close of the drawer hands focus back to the menu button. Set by
  // closeDrawer and read after the re-render, once the page behind is no longer inert.
  const restoreFocus = useRef(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  // Text to start a search with (e.g. the name of a question that wasn't found).
  const [paletteSeed, setPaletteSeed] = useState<{ query: string } | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const closeDrawer = useCallback((returnFocus: boolean) => {
    restoreFocus.current = returnFocus;
    setMobileOpen(false);
  }, []);

  useEffect(() => {
    if (mobileOpen || !restoreFocus.current) return;
    restoreFocus.current = false;
    menuButtonRef.current?.focus();
  }, [mobileOpen]);

  // Close the drawer whenever the route changes, and when the window grows past the
  // drawer breakpoint (else the page would stay inert on desktop).
  useEffect(() => closeDrawer(false), [pathname, closeDrawer]);
  useEffect(() => {
    if (!mobile) closeDrawer(false);
  }, [mobile, closeDrawer]);
  useEffect(() => recordVisit(pathname), [pathname]);

  const toggleSidebar = useCallback(() => {
    if (mobile) {
      restoreFocus.current = true;
      setMobileOpen((open) => !open);
    } else setCollapsed((c) => !c);
  }, [mobile, setCollapsed]);

  const openPalette = useCallback((query?: string) => {
    closeDrawer(false);
    if (query !== undefined) setPaletteSeed({ query });
    setPaletteOpen(true);
  }, [closeDrawer]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      // Another dialog (a confirm) owns the keyboard while it's open.
      const otherDialog = document.querySelector('dialog[open]:not(.palette)');
      if (mod && e.key.toLowerCase() === 'k') {
        // Capture phase, so this works inside the code editor too.
        e.preventDefault();
        e.stopPropagation();
        if (otherDialog) return;
        closeDrawer(false);
        setPaletteOpen((open) => !open);
      } else if (mod && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleSidebar();
      } else if (e.key === '/' && !mod && !e.altKey && !isTyping(e.target) && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        openPalette();
      } else if (e.key === '?' && !mod && !isTyping(e.target) && !document.querySelector('dialog[open]:not(.shortcuts)')) {
        // Toggles: `?` again closes the sheet.
        e.preventDefault();
        closeDrawer(false);
        setShortcutsOpen((open) => !open);
      } else if (e.key === 'Escape') {
        closeDrawer(true);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [toggleSidebar, openPalette, closeDrawer]);

  const actions = useMemo(
    (): PaletteAction[] => [
      { id: 'a:go-home', kind: 'action', title: 'Go to Home', keywords: ['dashboard', 'practice'], href: '/', icon: SECTION_ICONS.home },
      { id: 'a:go-quiz', kind: 'action', title: 'Quiz', subtitle: 'Flashcard decks', keywords: ['flashcards'], href: quizUrl(), icon: SECTION_ICONS.quiz },
      { id: 'a:go-notes', kind: 'action', title: 'Notes', subtitle: 'Reference material', keywords: ['reading'], href: notesUrl(), icon: SECTION_ICONS.notes },
      { id: 'a:go-blog', kind: 'action', title: 'Blog', subtitle: 'Engineering posts by year', keywords: ['articles', 'reading'], href: blogUrl(), icon: SECTION_ICONS.blog },
      { id: 'a:go-backend-blogs', kind: 'action', title: 'Backend Blogs', subtitle: 'Scalability and architecture posts', keywords: ['system design', 'architecture', 'scalability', 'articles'], href: backendBlogsUrl(), icon: SECTION_ICONS.backendBlogs },
      {
        id: 'a:toggle-sidebar',
        kind: 'action',
        title: collapsed ? 'Expand sidebar' : 'Collapse sidebar',
        keywords: ['sidebar', 'toggle', 'collapse', 'expand'],
        kbd: keysFor('sidebar'),
        icon: PanelLeft,
        run: toggleSidebar,
      },
      {
        id: 'a:shortcuts',
        kind: 'action',
        title: 'Keyboard shortcuts',
        keywords: ['keys', 'hotkeys', 'help'],
        kbd: keysFor('shortcuts'),
        icon: Keyboard,
        run: () => setShortcutsOpen(true),
      },
      { id: 'a:theme-light', kind: 'action', title: 'Theme: Light', keywords: ['appearance', 'mode'], icon: Sun, run: () => setThemeMode('light') },
      { id: 'a:theme-dark', kind: 'action', title: 'Theme: Dark', keywords: ['appearance', 'mode'], icon: Moon, run: () => setThemeMode('dark') },
      { id: 'a:theme-system', kind: 'action', title: 'Theme: System', keywords: ['appearance', 'mode', 'auto'], icon: SunMoon, run: () => setThemeMode('system') },
    ],
    [collapsed, toggleSidebar],
  );
  const jumpTo = useMemo(() => jumpToItems(actions), [actions]);

  return (
    <ToastProvider>
      <ConfirmProvider>
        <div className="app-shell">
          <Sidebar
            collapsed={collapsed}
            onToggleCollapsed={() => setCollapsed((c) => !c)}
            mobileOpen={mobileOpen}
            onCloseMobile={() => closeDrawer(true)}
            onOpenSearch={() => openPalette()}
            onOpenShortcuts={() => {
              closeDrawer(false);
              setShortcutsOpen(true);
            }}
          />
          {mobileOpen && <div className="sidebar-backdrop" onClick={() => closeDrawer(true)} aria-hidden />}

          {/* While the drawer is open, the page behind it can't be focused or read. */}
          <div className="main" inert={mobileOpen}>
            <header className="mobile-topbar">
              <button ref={menuButtonRef} type="button" className="icon-btn" onClick={() => setMobileOpen(true)} aria-label="Open menu">
                <Menu size={18} />
              </button>
              <Link to="/" className="brand">
                <BrandMark size={24} />
                Frontend Practice
              </Link>
              <button type="button" className="icon-btn" onClick={() => openPalette()} aria-label="Search">
                <Search size={18} />
              </button>
            </header>
            <OpenSearchContext.Provider value={openPalette}>
              <Suspense fallback={<div className="page-loading" aria-busy="true" />}>
                <Outlet />
              </Suspense>
            </OpenSearchContext.Provider>
          </div>
        </div>
        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          actions={actions}
          jumpTo={jumpTo}
          seed={paletteSeed}
        />
        <KeyboardShortcuts open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} context={shortcutContext(pathname)} />
        <TooltipLayer />
      </ConfirmProvider>
    </ToastProvider>
  );
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <CatalogPage /> },
      ...['js', 'dsa', 'react', 'vanilla', 'machine-coding'].map((track) => ({ path: `${track}/*`, element: <ContentRoute /> })),
      { path: 'q/*', element: <LegacyRedirect /> },
      { path: 'topics/*', element: <LegacyRedirect /> },
      { path: 'quiz', element: <QuizIndex /> },
      { path: 'quiz/:deck', element: <QuizDeckPage /> },
      { path: 'notes/*', element: <NotesPage /> },
      { path: 'blog/:year?', element: <BlogPage /> },
      { path: 'blog/*', element: <Navigate replace to={blogUrl()} /> },
      { path: 'backend-blogs/:section?', element: <BackendBlogsPage /> },
      { path: 'backend-blogs/*', element: <Navigate replace to={backendBlogsUrl()} /> },
    ],
  },
], { basename: import.meta.env.BASE_URL });

export default function App() {
  return <RouterProvider router={router} />;
}
