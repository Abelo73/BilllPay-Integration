import { useRoutes, type RouteObject } from 'react-router'

import { SellerHomePage } from './home'
import { SellerLayout } from './layout'
import { SellerMoneyPage } from './money'
import { SellerOrderPage, SellerOrdersPage } from './orders'
import { SellerProductEditPage, SellerProductsPage } from './products'
import { SellerNewProductPage } from './new-product'
import { SellerShopPage } from './shop-settings'
import { SellerPlanPage } from './plan'
import { SellerProblemsPage } from '../problem'
import { SellerVerifyPage } from './verify'
import { SellerShopQrPage } from './shop-qr'

const sellerRoutes: RouteObject[] = [
  {
    element: <SellerLayout />,
    children: [
      { index: true, element: <SellerHomePage /> },
      { path: 'orders', element: <SellerOrdersPage /> },
      { path: 'orders/:orderNumber', element: <SellerOrderPage /> },
      { path: 'products', element: <SellerProductsPage /> },
      { path: 'products/new', element: <SellerNewProductPage /> },
      { path: 'products/:productId', element: <SellerProductEditPage /> },
      { path: 'money', element: <SellerMoneyPage /> },
      { path: 'problems', element: <SellerProblemsPage /> },
      { path: 'plan', element: <SellerPlanPage /> },
      { path: 'shop', element: <SellerShopPage /> },
      { path: 'qr', element: <SellerShopQrPage /> },
      { path: 'verify', element: <SellerVerifyPage /> },
    ],
  },
]

/** Mounted at /seller/* and loaded lazily, so buyers don't download the seller screens. */
export default function SellerApp() {
  return useRoutes(sellerRoutes)
}
