"use client";
import { useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  PaginationState,
  useReactTable,
} from "@tanstack/react-table";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { useRef } from "react";

/**
 * Wrapper that keeps the previous page data around while loading more
 */
const useStablePaginatedQuery: typeof usePaginatedQuery = (query, ...args) => {
  const paginationResult = usePaginatedQuery(query, ...args);
  const stored = useRef(paginationResult?.results);

  if (paginationResult?.results !== undefined) {
    stored.current = paginationResult?.results;
  }

  return { ...paginationResult, results: stored.current };
}

export default function App() {
  const [paginationState, setPaginationState] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  const seedCompanies = useMutation(api.myFunctions.seedCompanies);
  const listCompanies = useStablePaginatedQuery(
    api.myFunctions.listCompanies,
    {
      sortOrder: "asc",
    },
    { initialNumItems: paginationState.pageSize * 2 }, // Load 2 pages initially
  );
  const companyCount = useQuery(api.myFunctions.companyCount);

  const table = useReactTable({
    data: listCompanies.results ?? [],
    getRowId: (row) => row._id,
    rowCount: companyCount ?? listCompanies.results.length ?? 0,
    columns: [
      {
        accessorKey: "name",
        header: "Name",
      },
      {
        accessorKey: "industry",
        header: "Industry",
      },
      {
        accessorKey: "description",
        header: "Description",
      },
    ],
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onPaginationChange: (updaterOrValue) => {
      const newPaginationState =
        typeof updaterOrValue === "function"
          ? updaterOrValue(paginationState)
          : updaterOrValue;

      if (newPaginationState.pageIndex > paginationState.pageIndex) {
        console.log("Loading more rows");
        listCompanies.loadMore(newPaginationState.pageSize);
      }

      console.log("New pagination state:", newPaginationState);
      setPaginationState(newPaginationState);
    },
    state: {
      pagination: paginationState,
    },
  });


  return (
    <>
      <header className="sticky top-0 z-10 bg-light dark:bg-dark p-4 border-b-2 border-slate-200 dark:border-slate-800">
        Convex + Tanstack Table
      </header>
      <main className="p-8 flex flex-col gap-16">
        <div className="flex flex-col gap-4">
          <button
            className="bg-blue-500 text-white px-4 py-2 rounded-md disabled:bg-gray-300 disabled:text-gray-500"
            onClick={() => void seedCompanies({ count: 100 })}
          >
            Seed 100 Companies
          </button>
        </div>
        <div className="flex flex-col gap-4">
          <table>
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {listCompanies.status === "LoadingFirstPage" && (
                <tr className="h-64">
                  <td
                    colSpan={table.getAllColumns().length}
                    className="text-center"
                  >
                    Loading...
                  </td>
                </tr>
              )}
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {listCompanies.results.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                className="bg-blue-500 text-white px-4 py-2 rounded-md disabled:bg-gray-300 disabled:text-gray-500"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                Previous
              </button>
              <span>
                {paginationState.pageIndex + 1} of {table.getPageCount()}
              </span>
              <button
                className="bg-blue-500 text-white px-4 py-2 rounded-md disabled:bg-gray-300 disabled:text-gray-500"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </main>

      <footer className="sticky bottom-0 z-10 bg-light dark:bg-dark p-4 border-t-2 border-slate-200 dark:border-slate-800">
        <span className="text-sm text-gray-500">Debug</span>
        <pre>
          {JSON.stringify({
            paginationState,
            "listCompanies.length": listCompanies.results.length,
            "companyCount": companyCount,
            "table.rowCount": table.getRowCount(),
            "table.pageCount": table.getPageCount(),
            "table.pageIndex": table.getState().pagination.pageIndex,
            "table.pageSize": table.getState().pagination.pageSize,
            "table.canPreviousPage": table.getCanPreviousPage(),
            "table.canNextPage": table.getCanNextPage(),
          }, null, 2)}
        </pre>
      </footer>
    </>
  );
}
