import React, { useEffect, useMemo, useState } from "react";
import {
  Routes,
  Route,
  Link,
  NavLink,
  useParams,
  useNavigate,
} from "react-router-dom";
import "./App.css";

// ---------- Layout with Navbar ----------
function Layout() {
  return (
    <div className="pl-app">
      <header className="pl-nav">
        <div className="pl-logo">Task 7 — Product Hub</div>
        <nav className="pl-nav-links">
          <NavLink to="/" end className="pl-nav-link">
            Products
          </NavLink>
        </nav>
      </header>

      <main className="pl-main">
        <Routes>
          <Route path="/" element={<ProductListPage />} />
          <Route path="/product/:id" element={<ProductDetailPage />} />
        </Routes>
      </main>
    </div>
  );
}

// ---------- Products List Page ----------
function ProductListPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("none");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // Fetch all products and categories once
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);

        const [prodRes, catRes] = await Promise.all([
          fetch("https://dummyjson.com/products?limit=100"),
          fetch("https://dummyjson.com/products/categories"),
        ]);

        if (!prodRes.ok || !catRes.ok) {
          throw new Error("Failed to load data");
        }

        const prodData = await prodRes.json();
        const catData = await catRes.json();

        if (!cancelled) {
          setProducts(prodData.products || []);
          setCategories(catData || []);
        }
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Derived list (filter + sort)
  const filtered = useMemo(() => {
    let result = [...products];

    if (category !== "all") {
      result = result.filter((p) => p.category === category);
    }

    if (sort === "price-asc") {
      result.sort((a, b) => a.price - b.price);
    } else if (sort === "price-desc") {
      result.sort((a, b) => b.price - a.price);
    }

    return result;
  }, [products, category, sort]);

  const totalPages = Math.ceil(filtered.length / pageSize) || 1;

  const currentPageItems = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  // Reset to page 1 when filter/sort changes
  useEffect(() => {
    setPage(1);
  }, [category, sort]);

  return (
    <section>
      <div className="pl-header-row">
        <h1 className="pl-page-title">Product Listing</h1>
        <span className="pl-count-badge">
          {filtered.length} items
        </span>
      </div>

      <div className="pl-layout">
        {/* Filters */}
        <aside className="pl-filters">
          <h3>Filter</h3>

          <label className="pl-label">Category</label>
          <select
  className="pl-select"
  value={category}
  onChange={(e) => setCategory(e.target.value)}
>
  <option value="all">All</option>
  {categories.map((c) => {
    // API sometimes gives string, sometimes object { slug, name, url }
    const value = typeof c === "string" ? c : c.slug;
    const label = typeof c === "string" ? c : c.name;
    return (
      <option key={value} value={value}>
        {label}
      </option>
    );
  })}
</select>

          <label className="pl-label">Sort by price</label>
          <select
            className="pl-select"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="none">None</option>
            <option value="price-asc">Low → High</option>
            <option value="price-desc">High → Low</option>
          </select>
        </aside>

        {/* Product grid */}
        <div className="pl-content">
          {loading && <p className="pl-muted">Loading products…</p>}
          {error && <p className="pl-error">Error: {error}</p>}

          {!loading && !error && (
            <>
              <div className="pl-grid">
                {currentPageItems.map((p) => (
                  <Link
                    key={p.id}
                    to={`/product/${p.id}`}
                    className="pl-card"
                  >
                    <div className="pl-img-wrap">
                      <img src={p.thumbnail} alt={p.title} />
                    </div>
                    <h3 className="pl-card-title">{p.title}</h3>
                    <p className="pl-card-brand">
                      {p.brand} · <span>{p.category}</span>
                    </p>
                    <div className="pl-card-footer">
                      <span className="pl-price">${p.price}</span>
                      <span className="pl-rating">
                        ★ {p.rating.toFixed(1)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Pagination */}
              <div className="pl-pagination">
                <button
                  className="pl-page-btn"
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  ‹ Prev
                </button>

                {Array.from({ length: totalPages }).map((_, idx) => {
                  const p = idx + 1;
                  return (
                    <button
                      key={p}
                      className={`pl-page-btn ${
                        p === page ? "active" : ""
                      }`}
                      onClick={() => setPage(p)}
                    >
                      {p}
                    </button>
                  );
                })}

                <button
                  className="pl-page-btn"
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next ›
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

// ---------- Product Details ----------
function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadProduct() {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(
          `https://dummyjson.com/products/${id}`
        );
        if (!res.ok) throw new Error("Product not found");
        const data = await res.json();
        if (!cancelled) setProduct(data);
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadProduct();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) return <p className="pl-muted">Loading product…</p>;
  if (error) return <p className="pl-error">Error: {error}</p>;
  if (!product) return <p className="pl-error">No product data.</p>;

  return (
    <section className="pl-detail-card">
      <button className="pl-back-btn" onClick={() => navigate(-1)}>
        ← Back
      </button>

      <div className="pl-detail-layout">
        <div className="pl-detail-images">
          <div className="pl-detail-main-img">
            <img src={product.thumbnail} alt={product.title} />
          </div>
          <div className="pl-detail-thumbs">
            {product.images.slice(0, 4).map((src, idx) => (
              <img key={idx} src={src} alt={`${product.title}-${idx}`} />
            ))}
          </div>
        </div>

        <div className="pl-detail-info">
          <h1>{product.title}</h1>
          <p className="pl-muted">{product.brand}</p>

          <p className="pl-detail-desc">{product.description}</p>

          <div className="pl-detail-meta">
            <span className="pl-price big">${product.price}</span>
            <span className="pl-rating">
              ★ {product.rating.toFixed(1)}
            </span>
          </div>

          <p>
            Category: <strong>{product.category}</strong>
          </p>
          <p>
            Stock:{" "}
            <strong
              className={
                product.stock > 0 ? "pl-in-stock" : "pl-out-stock"
              }
            >
              {product.stock > 0 ? "In stock" : "Out of stock"}
            </strong>
          </p>

          <button className="pl-primary-btn" disabled>
            Add to cart (demo)
          </button>
        </div>
      </div>
    </section>
  );
}

export default Layout;
