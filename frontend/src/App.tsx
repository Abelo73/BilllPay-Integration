import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router'

import { CallProvider } from '@/components/call-provider'
import { SiteLayout } from '@/components/site-layout'
import { ThemeProvider } from '@/components/theme-provider'
import { MessageAlerts } from '@/components/message-alerts'
import { InstallBanner } from '@/components/install-app'
import { Toaster } from '@/components/ui/sonner'
import { AccountPage } from '@/pages/account'
import { ChatPage } from '@/pages/chat'
import { ChatsPage } from '@/pages/chats'
import { SupportPage } from '@/pages/support'
import { LookPage, LooksPage } from '@/pages/looks'
import { NotificationsPage } from '@/pages/notifications'
import { JobPage, MyJobsPage, NewJobPage } from '@/pages/jobs'
import { EmployerPage, MyApplicationsPage, PersonPage, PostJobPage } from '@/pages/work/employer'
import { JobDetailPage, JobsPage } from '@/pages/work/jobs'
import { PostsPage } from '@/pages/posts'
import { MyCvPage } from '@/pages/work/my-cv'
import { ProCvPage } from '@/pages/work/pro-cv'
import { ProfilePage } from '@/pages/work/profile'
import { RemoteSitePage, RemoteSitesPage } from '@/pages/work/remote'
import { UnsubscribePage } from '@/pages/unsubscribe'
import { ProDashboardPage } from '@/pages/pro-dashboard'
import { ProProfilePage, ServicesPage } from '@/pages/services'
import { ProblemPage } from '@/pages/problem'
import { SavedSearchesPage } from '@/pages/saved-searches'
import { FavouritesPage } from '@/pages/favourites'
import { LoginPage, RegisterPage } from '@/pages/auth'
import { CheckoutPage } from '@/pages/checkout'
import { HomePage } from '@/pages/home'
import { NotFoundPage } from '@/pages/not-found'
import { OrderReceiptPage } from '@/pages/order-receipt'
import { OrderStatusPage } from '@/pages/order-status'
import { OrderTrackingPage } from '@/pages/order-tracking'
import { ProductPage } from '@/pages/product'
import { PublicProfilePage } from '@/pages/people'
import { ForgotPasswordPage } from '@/pages/forgot-password'
import { RiderTrackPage } from '@/pages/rider-track'
import { ShopPage } from '@/pages/shop'
import { CategoriesPage } from '@/pages/categories'
import { ShopPublicPage } from '@/pages/shop-page'
import { SiteQrPage } from '@/pages/site-qr'
import { InvitePage } from '@/pages/invite'
import { AboutPage } from '@/pages/about'
import { PrivacyPage } from '@/pages/privacy'
import { HelpPage } from '@/pages/help'
import { WelcomePage } from '@/pages/welcome'
import { InviteClaimer } from '@/components/invite-claimer'
import { trackPage } from '@/lib/track'
import { PageSkeleton } from '@/components/skeletons'

const AdminApp = lazy(() => import('@/pages/admin/routes'))
const SellerApp = lazy(() => import('@/pages/seller/routes'))
const SellPage = lazy(() => import('@/pages/seller/sell').then((m) => ({ default: m.SellPage })))

// shown while a section's code loads the first time (Sell, seller pages): the page's shape instead of a spinner
const spinner = <PageSkeleton />

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false } },
})

const router = createBrowserRouter([
  {
    path: '/admin/*',
    element: (
      <Suspense
        fallback={
          <div className="grid min-h-svh place-items-center">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        }
      >
        <AdminApp />
      </Suspense>
    ),
  },
  {
    element: (
      <CallProvider>
        <SiteLayout />
      </CallProvider>
    ),
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/shop', element: <ShopPage /> },
      { path: '/categories', element: <CategoriesPage /> },
      { path: '/product/:slug', element: <ProductPage /> },
      { path: '/people/:id', element: <PublicProfilePage /> },
      { path: '/shops/:slug', element: <ShopPublicPage /> },
      { path: '/qr', element: <SiteQrPage /> },
      { path: '/invite', element: <InvitePage /> },
      { path: '/about', element: <AboutPage /> },
      { path: '/privacy', element: <PrivacyPage /> },
      { path: '/unsubscribe', element: <UnsubscribePage /> },
      { path: '/help', element: <HelpPage /> },
      { path: '/welcome', element: <WelcomePage /> },
      { path: '/sell', element: <Suspense fallback={spinner}><SellPage /></Suspense> },
      { path: '/seller/*', element: <Suspense fallback={spinner}><SellerApp /></Suspense> },
      { path: '/checkout', element: <CheckoutPage /> },
      { path: '/checkout/return', element: <OrderStatusPage /> },
      { path: '/checkout/cancelled', element: <OrderStatusPage cancelled /> },
      { path: '/orders/track', element: <OrderStatusPage /> },
      { path: '/orders/receipt', element: <OrderReceiptPage /> },
      { path: '/orders/tracking', element: <OrderTrackingPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
      { path: '/rider/track/:secret', element: <RiderTrackPage /> },
      { path: '/account', element: <AccountPage /> },
      { path: '/chats', element: <ChatsPage /> },
      { path: '/chats/:id', element: <ChatPage /> },
      { path: '/support', element: <SupportPage /> },
      { path: '/looks', element: <LooksPage /> },
      { path: '/looks/:id', element: <LookPage /> },
      { path: '/notifications', element: <NotificationsPage /> },
      { path: '/problems/:id', element: <ProblemPage /> },
      { path: '/searches', element: <SavedSearchesPage /> },
      { path: '/favourites', element: <FavouritesPage /> },
      { path: '/services', element: <ServicesPage /> },
      { path: '/pros/:id', element: <ProProfilePage /> },
      { path: '/jobs', element: <MyJobsPage /> },
      { path: '/jobs/new', element: <NewJobPage /> },
      { path: '/jobs/:id', element: <JobPage /> },
      { path: '/work', element: <JobsPage /> },
      { path: '/posts', element: <PostsPage /> },
      { path: '/work/jobs/:id', element: <JobDetailPage /> },
      { path: '/work/remote', element: <RemoteSitesPage /> },
      { path: '/work/remote/:slug', element: <RemoteSitePage /> },
      { path: '/work/remote/:slug/:chapter', element: <RemoteSitePage /> },
      { path: '/work/profile', element: <ProfilePage /> },
      { path: '/work/my-cv', element: <MyCvPage /> },
      { path: '/work/applications', element: <MyApplicationsPage /> },
      { path: '/work/cv', element: <ProCvPage /> },
      { path: '/work/post', element: <PostJobPage /> },
      { path: '/work/employer', element: <EmployerPage /> },
      { path: '/work/people/:id', element: <PersonPage /> },
      { path: '/pro', element: <ProDashboardPage /> },
      { path: '/pro/jobs/:id', element: <JobPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

// each page opened counts for the team's Traffic page
trackPage()
router.subscribe(() => trackPage())

export default function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        <Toaster richColors position="top-center" />
        <MessageAlerts />
        <InstallBanner />
        <InviteClaimer />
      </QueryClientProvider>
    </ThemeProvider>
  )
}
