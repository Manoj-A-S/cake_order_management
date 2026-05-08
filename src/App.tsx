import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './views/Dashboard';
import { OrdersList } from './views/OrdersList';
import { OrderForm } from './views/OrderForm';
import { OrderDetail } from './views/OrderDetail';
import { CustomersList } from './views/CustomersList';

type MainView = 'dashboard' | 'orders' | 'customers';
type SubView = 'list' | 'detail' | 'new' | 'edit';

export default function App() {
  const [mainView, setMainView] = useState<MainView>('dashboard');
  const [subView, setSubView] = useState<SubView>('list');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [ordersRefreshKey, setOrdersRefreshKey] = useState(0);

  function navigate(view: MainView) {
    setMainView(view);
    setSubView('list');
    setSelectedOrderId(null);
  }

  function viewOrder(id: string) {
    setMainView('orders');
    setSelectedOrderId(id);
    setSubView('detail');
  }

  function editOrder() {
    setSubView('edit');
  }

  function newOrder() {
    setSelectedOrderId(null);
    setSubView('new');
  }

  function onOrderSaved() {
    setOrdersRefreshKey(k => k + 1);
    if (selectedOrderId) {
      setSubView('detail');
    } else {
      setSubView('list');
    }
  }

  function onOrderDeleted() {
    setOrdersRefreshKey(k => k + 1);
    setSelectedOrderId(null);
    setSubView('list');
  }

  function renderContent() {
    if (mainView === 'dashboard') {
      return (
        <Dashboard
          onViewOrder={viewOrder}
          onNavigateOrders={() => navigate('orders')}
        />
      );
    }

    if (mainView === 'customers') {
      return <CustomersList />;
    }

    if (subView === 'new' || subView === 'edit') {
      return (
        <OrderForm
          orderId={subView === 'edit' ? selectedOrderId : null}
          onBack={() => (subView === 'edit' && selectedOrderId ? setSubView('detail') : setSubView('list'))}
          onSaved={onOrderSaved}
        />
      );
    }

    if (subView === 'detail' && selectedOrderId) {
      return (
        <OrderDetail
          orderId={selectedOrderId}
          onBack={() => setSubView('list')}
          onEdit={editOrder}
          onDeleted={onOrderDeleted}
        />
      );
    }

    return (
      <OrdersList
        onViewOrder={viewOrder}
        onNewOrder={newOrder}
        refreshKey={ordersRefreshKey}
      />
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar currentView={mainView} onNavigate={navigate} />
      {renderContent()}
    </div>
  );
}
