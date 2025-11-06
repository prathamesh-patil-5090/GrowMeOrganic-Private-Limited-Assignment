import { useState, useEffect, useRef, useCallback } from "react";
import { DataTable, type DataTableStateEvent } from "primereact/datatable";
import { Column } from "primereact/column";
import { OverlayPanel } from "primereact/overlaypanel";
import { InputNumber } from "primereact/inputnumber";
import { Button } from "primereact/button";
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
  const [customSelectionCount, setCustomSelectionCount] = useState<
    number | null
  >(null);
  const [loading, setLoading] = useState(false);

  const selectedRowIds = useRef<Set<number>>(new Set());
  const deselectedRowIds = useRef<Set<number>>(new Set());

  const overlayPanelRef = useRef<OverlayPanel>(null);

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

  // Handle custom row selection
  const handleCustomSelection = async () => {
    if (customSelectionCount === null || customSelectionCount <= 0) {
      return;
    }

    selectedRowIds.current.clear();
    deselectedRowIds.current.clear();

    const rowsToSelect = customSelectionCount;
    let rowsCollected = 0;
    let page = 1;

    setLoading(true);

    try {
      while (rowsCollected < rowsToSelect) {
        const data = await fetchArtworkData(page);

        if (!data || !data.data || data.data.length === 0) {
          break;
        }

        const remainingToSelect = rowsToSelect - rowsCollected;
        const rowsFromThisPage = Math.min(remainingToSelect, data.data.length);

        for (let i = 0; i < rowsFromThisPage; i++) {
          const row = data.data[i];
          const rowId = row.id || (page - 1) * rowsPerPage + i;
          selectedRowIds.current.add(rowId);
        }

        rowsCollected += rowsFromThisPage;
        page++;
      }

      await loadData(currentPage);

      overlayPanelRef.current?.hide();
    } catch (error) {
      console.error("Error in custom selection:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <div
        style={{
          marginBottom: "1rem",
          display: "flex",
          gap: "1rem",
          alignItems: "center",
        }}
      >
        <Button
          label="Custom Selection"
          icon="pi pi-check-square"
          onClick={(e) => overlayPanelRef.current?.toggle(e)}
        />
        <span>Total Selected: {selectedRowIds.current.size}</span>
      </div>

      <OverlayPanel ref={overlayPanelRef}>
        <div
          style={{
            padding: "1rem",
            display: "flex",
            flexDirection: "column",
            gap: "1rem",
          }}
        >
          <label htmlFor="customSelection">Select number of rows:</label>
          <InputNumber
            id="customSelection"
            value={customSelectionCount}
            onValueChange={(e) => setCustomSelectionCount(e.value ?? null)}
            placeholder="Enter number of rows"
            min={0}
          />
          <Button
            label="Submit"
            icon="pi pi-check"
            onClick={handleCustomSelection}
            disabled={!customSelectionCount || customSelectionCount <= 0}
          />
        </div>
      </OverlayPanel>

      <DataTable
        value={dataTableInfo}
        selection={selectedRows}
        onSelectionChange={onSelectionChange}
        dataKey="id"
        selectionMode="multiple"
        stripedRows
        paginator
        lazy
        loading={loading}
        rows={rowsPerPage}
        totalRecords={totalRecords}
        first={currentPage * rowsPerPage}
        onPage={onPageChange}
        rowsPerPageOptions={[12]}
        tableStyle={{ minWidth: "50rem" }}
      >
        <Column selectionMode="multiple" headerStyle={{ width: "3rem" }} />
        <Column field="title" header="Title" />
        <Column field="place_of_origin" header="Place Of Origin" />
        <Column field="artist_display" header="Artist Display" />
        <Column field="inscriptions" header="Inscriptions" />
        <Column field="date_start" header="Start date" />
        <Column field="date_end" header="End date" />
      </DataTable>
    </div>
  );
}
