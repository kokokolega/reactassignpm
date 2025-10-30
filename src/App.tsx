import { useState, useEffect, useRef } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { OverlayPanel } from 'primereact/overlaypanel';
import { InputText } from 'primereact/inputtext';
import { Dialog } from 'primereact/dialog';
import { InputTextarea } from 'primereact/inputtextarea';
import { InputNumber } from 'primereact/inputnumber';
import { confirmDialog, ConfirmDialog } from 'primereact/confirmdialog';

import 'primereact/resources/themes/lara-light-indigo/theme.css';
import 'primereact/resources/primereact.min.css';
import 'primeicons/primeicons.css';

import './App.css';

interface Artwork {
  id: number;
  title: string;
  place_of_origin: string;
  artist_display: string;
  inscriptions: string;
  date_start: number;
  date_end: number;
}

interface ApiResponse {
  pagination: {
    total: number;
    limit: number;
    offset: number;
    total_pages: number;
    current_page: number;
  };
  data: Artwork[];
}

function App() {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalRecords, setTotalRecords] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRows, setSelectedRows] = useState<Artwork[]>([]);
  const [rowsPerPage] = useState(12);
  
  // Store selected/unselected row IDs across pages
  const selectedRowIds = useRef<Set<number>>(new Set());
  const overlayPanelRef = useRef<OverlayPanel>(null);
  const [selectionInput, setSelectionInput] = useState('');
  
  // Edit dialog state
  const [editDialogVisible, setEditDialogVisible] = useState(false);
  const [editingArtwork, setEditingArtwork] = useState<Artwork | null>(null);

  // Fetch artworks from API
  const fetchArtworks = async (page: number) => {
    setLoading(true);
    try {
      const response = await fetch(
        `https://api.artic.edu/api/v1/artworks?page=${page}&limit=${rowsPerPage}`
      );
      const data: ApiResponse = await response.json();
      
      setArtworks(data.data);
      setTotalRecords(data.pagination.total);
      
      // Restore selection state for current page
      const currentPageSelected = data.data.filter((artwork) =>
        selectedRowIds.current.has(artwork.id)
      );
      setSelectedRows(currentPageSelected);
    } catch (error) {
      console.error('Error fetching artworks:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load first page on mount
  useEffect(() => {
    fetchArtworks(1);
  }, []);

  // Handle page change
  const onPageChange = (event: any) => {
    const newPage = event.page + 1; // PrimeReact uses 0-based index
    setCurrentPage(newPage);
    fetchArtworks(newPage);
  };

  // Handle row selection
  const onSelectionChange = (e: any) => {
    const newSelection = e.value as Artwork[];
    setSelectedRows(newSelection);
    
    // Update selected row IDs
    const currentPageIds = new Set(artworks.map((a) => a.id));
    
    // Remove all current page IDs from selection
    currentPageIds.forEach((id) => {
      selectedRowIds.current.delete(id);
    });
    
    // Add newly selected IDs
    newSelection.forEach((row) => {
      selectedRowIds.current.add(row.id);
    });
  };

  // Handle select all on current page
  const onSelectAllChange = (e: any) => {
    if (e.checked) {
      // Select all on current page
      artworks.forEach((artwork) => {
        selectedRowIds.current.add(artwork.id);
      });
      setSelectedRows([...artworks]);
    } else {
      // Deselect all on current page
      artworks.forEach((artwork) => {
        selectedRowIds.current.delete(artwork.id);
      });
      setSelectedRows([]);
    }
  };

  // Handle custom row selection via overlay panel
  const handleSubmitSelection = () => {
    const rowNumbers = selectionInput
      .split(',')
      .map((num) => num.trim())
      .filter((num) => num !== '')
      .map((num) => parseInt(num, 10));

    rowNumbers.forEach((rowNum) => {
      if (rowNum >= 0 && rowNum < artworks.length) {
        const artwork = artworks[rowNum];
        selectedRowIds.current.add(artwork.id);
      }
    });

    // Update selected rows for current page
    const currentPageSelected = artworks.filter((artwork) =>
      selectedRowIds.current.has(artwork.id)
    );
    setSelectedRows(currentPageSelected);
    
    setSelectionInput('');
    overlayPanelRef.current?.hide();
  };

  // Handle edit
  const handleEdit = (artwork: Artwork) => {
    setEditingArtwork({ ...artwork });
    setEditDialogVisible(true);
  };

  // Handle save edit
  const handleSaveEdit = () => {
    if (editingArtwork) {
      // Update the artwork in the current page
      setArtworks(artworks.map(art => 
        art.id === editingArtwork.id ? editingArtwork : art
      ));
      setEditDialogVisible(false);
      setEditingArtwork(null);
    }
  };

  // Handle delete
  const handleDelete = (artwork: Artwork) => {
    confirmDialog({
      message: `Are you sure you want to delete "${artwork.title}"?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        // Remove from current page
        setArtworks(artworks.filter(art => art.id !== artwork.id));
        // Remove from selection if selected
        selectedRowIds.current.delete(artwork.id);
        setSelectedRows(selectedRows.filter(row => row.id !== artwork.id));
        // Update total records
        setTotalRecords(prev => prev - 1);
      }
    });
  };

  // Action buttons template
  const actionBodyTemplate = (rowData: Artwork) => {
    return (
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <Button 
          icon="pi pi-pencil" 
          rounded 
          outlined 
          severity="info"
          onClick={() => handleEdit(rowData)}
          tooltip="Edit"
        />
        <Button 
          icon="pi pi-trash" 
          rounded 
          outlined 
          severity="danger"
          onClick={() => handleDelete(rowData)}
          tooltip="Delete"
        />
      </div>
    );
  };

  // Custom header for checkbox column
  const checkboxHeader = (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <i 
        className="pi pi-chevron-down" 
        style={{ cursor: 'pointer', fontSize: '1rem' }}
        onClick={(e) => overlayPanelRef.current?.toggle(e)}
      />
    </div>
  );

  return (
    <div className="app-container">
      <ConfirmDialog />
      
      <h1>Reactassignpm</h1>
      
      <OverlayPanel ref={overlayPanelRef}>
        <div style={{ padding: '1rem', minWidth: '250px' }}>
          <label htmlFor="row-selection" style={{ display: 'block', marginBottom: '0.5rem' }}>
            Select rows...
          </label>
          <InputText
            id="row-selection"
            value={selectionInput}
            onChange={(e) => setSelectionInput(e.target.value)}
            placeholder="Enter row numbers (e.g., 0,1,2)"
            style={{ width: '100%', marginBottom: '0.5rem' }}
          />
          <Button 
            label="Submit" 
            onClick={handleSubmitSelection}
            style={{ width: '100%' }}
          />
        </div>
      </OverlayPanel>

      <DataTable
        value={artworks}
        loading={loading}
        paginator
        rows={rowsPerPage}
        totalRecords={totalRecords}
        lazy
        first={(currentPage - 1) * rowsPerPage}
        onPage={onPageChange}
        selection={selectedRows}
        onSelectionChange={onSelectionChange}
        dataKey="id"
        tableStyle={{ minWidth: '50rem' }}
        selectionMode="checkbox"
        onSelectAllChange={onSelectAllChange}
      >
        <Column 
          selectionMode="multiple" 
          headerStyle={{ width: '3rem' }}
          header={checkboxHeader}
        />
        <Column field="title" header="Title" style={{ minWidth: '200px' }} />
        <Column field="place_of_origin" header="Place of Origin" style={{ minWidth: '150px' }} />
        <Column field="artist_display" header="Artist" style={{ minWidth: '200px' }} />
        <Column field="inscriptions" header="Inscriptions" style={{ minWidth: '150px' }} />
        <Column field="date_start" header="Date Start" />
        <Column field="date_end" header="Date End" />
        <Column header="Actions" body={actionBodyTemplate} style={{ width: '150px' }} />
      </DataTable>

      <Dialog
        header="Edit Artwork"
        visible={editDialogVisible}
        style={{ width: '600px' }}
        onHide={() => setEditDialogVisible(false)}
        footer={
          <div>
            <Button label="Cancel" icon="pi pi-times" onClick={() => setEditDialogVisible(false)} severity="secondary" />
            <Button label="Save" icon="pi pi-check" onClick={handleSaveEdit} />
          </div>
        }
      >
        {editingArtwork && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label htmlFor="title" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
                Title
              </label>
              <InputText
                id="title"
                value={editingArtwork.title || ''}
                onChange={(e) => setEditingArtwork({ ...editingArtwork, title: e.target.value })}
                style={{ width: '100%' }}
              />
            </div>
            
            <div>
              <label htmlFor="place" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
                Place of Origin
              </label>
              <InputText
                id="place"
                value={editingArtwork.place_of_origin || ''}
                onChange={(e) => setEditingArtwork({ ...editingArtwork, place_of_origin: e.target.value })}
                style={{ width: '100%' }}
              />
            </div>
            
            <div>
              <label htmlFor="artist" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
                Artist
              </label>
              <InputTextarea
                id="artist"
                value={editingArtwork.artist_display || ''}
                onChange={(e) => setEditingArtwork({ ...editingArtwork, artist_display: e.target.value })}
                rows={3}
                style={{ width: '100%' }}
              />
            </div>
            
            <div>
              <label htmlFor="inscriptions" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
                Inscriptions
              </label>
              <InputTextarea
                id="inscriptions"
                value={editingArtwork.inscriptions || ''}
                onChange={(e) => setEditingArtwork({ ...editingArtwork, inscriptions: e.target.value })}
                rows={2}
                style={{ width: '100%' }}
              />
            </div>
            
            <div style={{ display: 'flex', gap: '1rem' }}>
              <div style={{ flex: 1 }}>
                <label htmlFor="date_start" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
                  Date Start
                </label>
                <InputNumber
                  id="date_start"
                  value={editingArtwork.date_start}
                  onValueChange={(e) => setEditingArtwork({ ...editingArtwork, date_start: e.value || 0 })}
                  style={{ width: '100%' }}
                />
              </div>
              
              <div style={{ flex: 1 }}>
                <label htmlFor="date_end" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
                  Date End
                </label>
                <InputNumber
                  id="date_end"
                  value={editingArtwork.date_end}
                  onValueChange={(e) => setEditingArtwork({ ...editingArtwork, date_end: e.value || 0 })}
                  style={{ width: '100%' }}
                />
              </div>
            </div>
          </div>
        )}
      </Dialog>

      <div style={{ marginTop: '1rem', fontSize: '0.9rem', color: '#666' }}>
        Total selected rows across all pages: {selectedRowIds.current.size}
      </div>
    </div>
  );
}

export default App;
