import { useState, useEffect, useRef, useCallback } from "react";
import { DataTable, type DataTableStateEvent } from "primereact/datatable";
import { Column } from "primereact/column";
import type { dataTableType } from "../types/dataTableType";
import { fetchArtworkData } from "../services/ArtworkService";

interface SelectionEvent {
  value: dataTableType[];
}

export default function ReactDataTable() {
  const [dataTableInfo, setDataTableInfo] = useState<dataTableType[]>([]);
  const [selectedRows, setSelectedRows] = useState<dataTableType[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalRecords, setTotalRecords] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(12);
  const [loading, setLoading] = useState(false);

  const selectedRowIds = useRef<Set<number>>(new Set());
  const deselectedRowIds = useRef<Set<number>>(new Set());

  const restoreSelectionForCurrentPage = useCallback(
    (pageData: dataTableType[]) => {
      const selected: dataTableType[] = [];

      pageData.forEach((row) => {
        const rowId = row.id;

        if (
          selectedRowIds.current.has(rowId) &&
          !deselectedRowIds.current.has(rowId)
        ) {
          selected.push(row);
        }
      });

      setSelectedRows(selected);
    },
    []
  );

  const loadData = useCallback(
    async (pageIndex: number) => {
      setLoading(true);
      try {
        const apiPage = pageIndex + 1;
        const data = await fetchArtworkData(apiPage);

        if (data && data.data) {
          const dataWithIds = data.data.map(
            (item: dataTableType & { id?: number }, index: number) => ({
              ...item,
              id: item.id || (apiPage - 1) * rowsPerPage + index,
            })
          ) as dataTableType[];

          setDataTableInfo(dataWithIds);
          setTotalRecords(data.pagination?.total || 0);

          restoreSelectionForCurrentPage(dataWithIds);
        }
      } catch (error) {
        console.error("Error loading data:", error);
      } finally {
        setLoading(false);
      }
    },
    [rowsPerPage, restoreSelectionForCurrentPage]
  );

  useEffect(() => {
    loadData(currentPage);
  }, [currentPage, loadData]);

  const onPageChange = (event: DataTableStateEvent) => {
    if (event.page !== undefined && event.rows !== undefined) {
      setCurrentPage(event.page);
      setRowsPerPage(event.rows);
    }
  };

  // Handle row selection
  const onSelectionChange = (e: SelectionEvent) => {
    const newSelection = e.value;
    setSelectedRows(newSelection);

    const currentPageIds = new Set(dataTableInfo.map((row) => row.id));
    const newSelectionIds = new Set(newSelection.map((row) => row.id));

    currentPageIds.forEach((id: number) => {
      if (newSelectionIds.has(id)) {
        selectedRowIds.current.add(id);
        deselectedRowIds.current.delete(id);
      } else {
        selectedRowIds.current.delete(id);
        deselectedRowIds.current.add(id);
      }
    });
  };

  // Clear all selections
  const clearAllSelections = () => {
    selectedRowIds.current.clear();
    deselectedRowIds.current.clear();
    setSelectedRows([]);
  };

  return (
    <div className="card">
      <a
        href="https://github.com/prathamesh-patil-5090"
        style={{ fontWeight: "bold", fontSize: "large" }}
      >
        GrowMeOrganic Private Limited Assignment Done by Prathamesh Patil
      </a>
      <div
        className="mt-10"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "1rem",
          padding: "0.75rem",
          backgroundColor: "#f8f9fa",
          borderRadius: "0.25rem",
        }}
      >
        <span style={{ color: "#495057", fontWeight: "500" }}>
          Selected Rows: {selectedRowIds.current.size}
        </span>
        <button
          onClick={clearAllSelections}
          disabled={selectedRowIds.current.size === 0}
          style={{
            padding: "0.5rem 1rem",
            backgroundColor:
              selectedRowIds.current.size > 0 ? "#dc3545" : "#e9ecef",
            color: selectedRowIds.current.size > 0 ? "white" : "#6c757d",
            border: "none",
            borderRadius: "0.25rem",
            cursor: selectedRowIds.current.size > 0 ? "pointer" : "not-allowed",
            fontWeight: "500",
            transition: "all 0.2s",
          }}
        >
          Clear All Selections
        </button>
      </div>
      <DataTable
        value={dataTableInfo}
        selection={selectedRows}
        onSelectionChange={onSelectionChange}
        dataKey="id"
        selectionMode="multiple"
        paginator
        lazy
        loading={loading}
        rows={rowsPerPage}
        totalRecords={totalRecords}
        first={currentPage * rowsPerPage}
        onPage={onPageChange}
        rowsPerPageOptions={[12]}
        tableStyle={{ minWidth: "50rem" }}
        paginatorTemplate="CurrentPageReport PrevPageLink PageLinks NextPageLink"
        currentPageReportTemplate="Showing {first} to {last} of {totalRecords} entries"
        paginatorClassName="custom-paginator"
      >
        <Column selectionMode="multiple" headerStyle={{ width: "3rem" }} />
        <Column field="title" header="TITLE" style={{ fontWeight: "600" }} />
        <Column field="place_of_origin" header="PLACE OF ORIGIN" />
        <Column field="artist_display" header="ARTIST" />
        <Column
          field="inscriptions"
          header="INSCRIPTIONS"
          body={(rowData) => rowData.inscriptions || "N/A"}
        />
        <Column field="date_start" header="START DATE" />
        <Column field="date_end" header="END DATE" />
      </DataTable>
    </div>
  );
}
