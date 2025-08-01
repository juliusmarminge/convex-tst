import { faker } from "@faker-js/faker";
import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { paginationOptsValidator } from "convex/server";

export const listCompanies = query({
  args: {
    paginationOpts: paginationOptsValidator,
    sortOrder: v.optional(v.union(v.literal("asc"), v.literal("desc"))),
  },
  handler: async (ctx, args) => {
    const { paginationOpts, sortOrder = "asc" } = args;
    const companies = await ctx.db
      .query("companies")
      .order(sortOrder)
      .paginate(paginationOpts);
    return companies;
  },
});

export const companyCount = query({
  handler: async (ctx) => {
    return await ctx.db
      .query("companies")
      .collect()
      .then((companies) => companies.length);
  },
});

export const seedCompanies = mutation({
  args: {
    count: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { count = 100 } = args;

    await Promise.all(
      Array.from({ length: count }, async () => {
        await ctx.db.insert("companies", {
          name: faker.company.name(),
          industry: faker.commerce.department(),
          description: faker.commerce.productDescription(),
        });
      }),
    );
  },
});
