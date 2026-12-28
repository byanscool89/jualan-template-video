import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, testFirestoreConnection } from './lib/firebase';
import {
  createFirestoreOrder,
  createFirestoreTemplate,
  fetchFirestoreTemplates,
  subscribeFirestoreOrders,
  syncFirebaseUserProfile,
  updateFirestoreOrderStatus,
} from './lib/storeService';
import { INITIAL_TEMPLATES } from './data/templates';
import type {
  AppView,
  CartItem,
  OrderRecord,
  OrderStatus,
  UserAccount,
  VideoTemplate,
} from './types/store';
import { getOwnedTemplateIds } from './utils/storeLogic';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { CatalogSection } from './components/CatalogSection';
import { Footer } from './components/Footer';
import { CartDrawer, type DrawerStep } from './components/CartDrawer';
import { MyTemplatesView } from './components/MyTemplatesView';
import { StudioEditor } from './components/StudioEditor';
import { AuthModal } from './components/AuthModal';
import { AdminDashboard } from './components/AdminDashboard';

const CART_STORAGE_KEY = 'febyandev_cart_v2';

function readCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [firestoreTemplates, setFirestoreTemplates] = useState<VideoTemplate[]>(
    [],
  );
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>(readCart);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);

  const [activeView, setActiveView] = useState<AppView>('store');
  const [studioTemplateId, setStudioTemplateId] = useState<string>(
    INITIAL_TEMPLATES[0].id,
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [drawerStep, setDrawerStep] = useState<DrawerStep>('cart');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Merge built-in catalog + Firestore Admin-published templates
  const allTemplates = useMemo(() => {
    const map = new Map<string, VideoTemplate>();
    for (const t of INITIAL_TEMPLATES) {
      map.set(t.id, t);
    }
    for (const t of firestoreTemplates) {
      map.set(t.id, t);
    }
    return Array.from(map.values());
  }, [firestoreTemplates]);

  const ownedIds = useMemo(
    () => getOwnedTemplateIds(currentUser, orders, allTemplates),
    [currentUser, orders, allTemplates],
  );

  const flagshipTemplate = allTemplates[0] || INITIAL_TEMPLATES[0];
  const studioTemplate =
    allTemplates.find((t) => t.id === studioTemplateId) || flagshipTemplate;

  useEffect(() => {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
  }, [cartItems]);

  // Boot Firestore connection check, fetch catalog templates, and subscribe to real Firebase Auth
  useEffect(() => {
    testFirestoreConnection();
    fetchFirestoreTemplates().then((remoteTemplates) => {
      if (remoteTemplates.length > 0) {
        setFirestoreTemplates(remoteTemplates);
      }
    });

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setCurrentUser(null);
        setOrders([]);
        return;
      }
      try {
        const profile = await syncFirebaseUserProfile(
          fbUser.uid,
          fbUser.displayName || 'Pengguna',
          fbUser.email || '',
        );
        setCurrentUser(profile);
      } catch (err) {
        console.error('Auth profile sync error:', err);
      }
    });

    return () => unsubAuth();
  }, []);

  // Subscribe to real-time Firestore orders for the signed-in buyer or Admin
  useEffect(() => {
    if (!currentUser) {
      setOrders([]);
      return;
    }
    const unsubOrders = subscribeFirestoreOrders(currentUser, (liveOrders) => {
      setOrders(liveOrders);
    });
    return () => unsubOrders();
  }, [currentUser?.uid, currentUser?.role]);

  const handleNavigate = (view: AppView, anchorId?: string) => {
    if (view === 'admin' && currentUser?.role !== 'admin') {
      setAuthModalOpen(true);
      return;
    }
    setActiveView(view);
    if (anchorId) {
      window.setTimeout(() => {
        const el = document.getElementById(anchorId);
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAddToCart = (template: VideoTemplate) => {
    if (ownedIds.includes(template.id)) {
      handleOpenStudio(template);
      return;
    }
    setCartItems((prev) =>
      prev.some((i) => i.templateId === template.id)
        ? prev
        : [...prev, { templateId: template.id }],
    );
  };

  const handleQuickCheckout = (template: VideoTemplate) => {
    if (ownedIds.includes(template.id)) {
      handleOpenStudio(template);
      return;
    }
    setCartItems((prev) =>
      prev.some((i) => i.templateId === template.id)
        ? prev
        : [...prev, { templateId: template.id }],
    );
    setDrawerStep('checkout');
    setCartOpen(true);
  };

  const handleRemoveCartItem = (templateId: string) => {
    setCartItems((prev) => prev.filter((i) => i.templateId !== templateId));
  };

  const handleCreateOrder = async (newOrder: OrderRecord) => {
    await createFirestoreOrder(newOrder);
    setCartItems([]);
  };

  const handleMarkOrderPaid = async (paidOrder: OrderRecord) => {
    await updateFirestoreOrderStatus(paidOrder.id, 'paid');
  };

  const handleAdminUpdateOrderStatus = async (
    orderId: string,
    status: OrderStatus,
  ) => {
    await updateFirestoreOrderStatus(orderId, status);
  };

  const handleAdminAddTemplate = async (template: VideoTemplate) => {
    await createFirestoreTemplate(template);
    setFirestoreTemplates((prev) => [template, ...prev]);
  };

  const handleOpenStudio = (template: VideoTemplate) => {
    setStudioTemplateId(template.id);
    setActiveView('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    await signOut(auth).catch(() => {});
    setCurrentUser(null);
    setOrders([]);
    if (activeView === 'admin') {
      setActiveView('store');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f4efe4] text-[#1c1917] overflow-x-clip">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        cartCount={cartItems.length}
        ownedCount={ownedIds.length}
        onOpenCart={() => {
          setDrawerStep('cart');
          setCartOpen(true);
        }}
        currentUser={currentUser}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {activeView === 'store' && (
          <>
            <HeroSection
              flagship={flagshipTemplate}
              isFlagshipOwned={ownedIds.includes(flagshipTemplate.id)}
              onExploreCatalog={() => handleNavigate('store', 'katalog')}
              onBuyFlagship={handleQuickCheckout}
              onEditFlagship={handleOpenStudio}
            />
            <HowItWorksSection />
            <CatalogSection
              templates={allTemplates}
              cartIds={cartItems.map((i) => i.templateId)}
              ownedIds={ownedIds}
              onAddToCart={handleAddToCart}
              onQuickCheckout={handleQuickCheckout}
              onOpenStudio={handleOpenStudio}
            />
          </>
        )}

        {activeView === 'my-templates' && (
          <MyTemplatesView
            templates={allTemplates}
            ownedIds={ownedIds}
            orders={orders}
            currentUser={currentUser}
            onOpenStudio={handleOpenStudio}
            onBackToCatalog={() => handleNavigate('store', 'katalog')}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}

        {activeView === 'studio' && (
          <StudioEditor
            template={studioTemplate}
            onBack={() => handleNavigate('my-templates')}
          />
        )}

        {activeView === 'admin' && currentUser?.role === 'admin' && (
          <AdminDashboard
            templates={allTemplates}
            orders={orders}
            onAddTemplate={handleAdminAddTemplate}
            onUpdateOrderStatus={handleAdminUpdateOrderStatus}
            onBackToStore={() => handleNavigate('store')}
            onOpenStudio={handleOpenStudio}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      <CartDrawer
        isOpen={cartOpen}
        initialStep={drawerStep}
        items={cartItems}
        templates={allTemplates}
        orders={orders}
        currentUser={currentUser}
        onClose={() => setCartOpen(false)}
        onRemoveItem={handleRemoveCartItem}
        onCreateOrder={handleCreateOrder}
        onMarkOrderPaid={handleMarkOrderPaid}
        onOpenAuth={() => {
          setCartOpen(false);
          setAuthModalOpen(true);
        }}
        onGoToMyTemplates={() => handleNavigate('my-templates')}
        onOpenStudio={handleOpenStudio}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
