import React from 'react';
import LiveCounter from './LiveCounter';
import ProductPricing from './ProductPricing';
import DeliveryPartner from './DeliveryPartner';
import POSTerminal from './POSTerminal';

type POSModuleCode =
  | 'live_counter'
  | 'product_pricing'
  | 'delivery_partner'
  | 'cashier_counter'
  | 'waiter_counter';

type POSCounterScreenProps = {
  moduleCode?: string;
  onBack?: () => void;
};

const resolvePOSModule = (code?: string): POSModuleCode => {
  switch (code) {
    case 'product_pricing':
    case 'delivery_partner':
    case 'cashier_counter':
    case 'waiter_counter':
    case 'live_counter':
      return code;
    default:
      return 'live_counter';
  }
};

export default function POSCounterScreen({ moduleCode, onBack }: POSCounterScreenProps) {
  const currentModule = resolvePOSModule(moduleCode);

  switch (currentModule) {
    case 'live_counter':
      return <LiveCounter />;
    case 'product_pricing':
      return <ProductPricing />;
    case 'delivery_partner':
      return <DeliveryPartner />;
    case 'cashier_counter':
      return <POSTerminal onBack={onBack} />;
    case 'waiter_counter':
      return <POSTerminal isWaiter onBack={onBack} />;
  }
}
