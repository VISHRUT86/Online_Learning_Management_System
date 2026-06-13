// ─── API FEATURES CLASS ───────────────────────────────────────────────────────
// Chainable utility for filtering, sorting, field selection, and pagination
// Usage:
//   const features = new APIFeatures(Course.find(), req.query)
//     .filter()
//     .search('title', 'description')
//     .sort()
//     .limitFields()
//     .paginate();
//   const courses = await features.query;

class APIFeatures {
  constructor(query, queryString) {
    this.query = query;               // Mongoose query object
    this.queryString = queryString;   // req.query
  }

  // ── Filter: supports [gt], [gte], [lt], [lte], [in] operators ──────────────
  filter() {
    const queryObj = { ...this.queryString };
    const excludedFields = ['page', 'sort', 'limit', 'fields', 'search'];
    excludedFields.forEach((field) => delete queryObj[field]);

    // Convert operators: { price: { gt: '100' } } → { price: { $gt: 100 } }
    let queryStr = JSON.stringify(queryObj);
    queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in|ne|nin)\b/g, (match) => `$${match}`);

    this.query = this.query.find(JSON.parse(queryStr));
    return this;
  }

  // ── Full-text search across specified fields ──────────────────────────────
  search(...fields) {
    if (this.queryString.search) {
      const regex = new RegExp(this.queryString.search, 'i');
      const orConditions = fields.map((field) => ({ [field]: { $regex: regex } }));
      this.query = this.query.find({ $or: orConditions });
    }
    return this;
  }

  // ── Sort: ?sort=price,-createdAt ──────────────────────────────────────────
  sort() {
    if (this.queryString.sort) {
      const sortBy = this.queryString.sort.split(',').join(' ');
      this.query = this.query.sort(sortBy);
    } else {
      this.query = this.query.sort('-createdAt');
    }
    return this;
  }

  // ── Field selection: ?fields=title,price,instructor ───────────────────────
  limitFields() {
    if (this.queryString.fields) {
      const fields = this.queryString.fields.split(',').join(' ');
      this.query = this.query.select(fields);
    } else {
      this.query = this.query.select('-__v');
    }
    return this;
  }

  // ── Pagination: ?page=2&limit=10 ──────────────────────────────────────────
  paginate() {
    const page = Math.max(1, Number(this.queryString.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(this.queryString.limit) || 12));
    const skip = (page - 1) * limit;
    this.query = this.query.skip(skip).limit(limit);
    this._page = page;
    this._limit = limit;
    return this;
  }

  // ── Get pagination metadata ───────────────────────────────────────────────
  async getPaginationMeta(model, filterConditions = {}) {
    const total = await model.countDocuments(filterConditions);
    return {
      total,
      page: this._page || 1,
      limit: this._limit || 12,
      pages: Math.ceil(total / (this._limit || 12)),
    };
  }
}

module.exports = APIFeatures;