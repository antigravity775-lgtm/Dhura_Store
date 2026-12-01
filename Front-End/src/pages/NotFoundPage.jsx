import React from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import SEO from '../components/SEO';

/**
 * 404 page. Replaces the old `<Navigate to="/" />` catch-all, which made every
 * unknown URL look like a redirect to Google ("Page with redirect").
 * Stays on the same URL and is marked noindex.
 */
const NotFoundPage = () => (
  <Layout>
    <SEO title="الصفحة غير موجودة" description="الصفحة المطلوبة غير موجودة." noIndex />
    <main className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
      <h1 className="text-2xl font-extrabold text-stone-900 dark:text-white mb-2">الصفحة غير موجودة</h1>
      <p className="text-sm text-stone-600 dark:text-stone-300 mb-6">
        الرابط الذي فتحته غير صحيح أو تم حذفه.
      </p>
      <div className="flex gap-3">
        <Link to="/" className="px-6 py-2.5 bg-stone-900 text-white font-bold rounded-sm text-sm">الرئيسية</Link>
        <Link to="/products" className="px-6 py-2.5 border border-stone-300 text-stone-900 dark:text-white font-bold rounded-sm text-sm">كل المنتجات</Link>
      </div>
    </main>
  </Layout>
);

export default NotFoundPage;
