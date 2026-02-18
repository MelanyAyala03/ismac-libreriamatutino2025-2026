import { ChangeDetectorRef, Component, ElementRef, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { Libro } from '../../model/libro.model';
import { Autor } from '../../model/autor.model';
import { Categoria } from '../../model/categoria.model';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { LibroService } from '../../services/libro';
import { AutorService } from '../../services/autor';
import { CategoriaService } from '../../services/categoria';
import { HttpClient } from '@angular/common/http';
import { MatDialog } from '@angular/material/dialog';
import Swal from 'sweetalert2';
import { NgForm } from '@angular/forms';

@Component({
  selector: 'app-libro',
  standalone: false,
  templateUrl: './libro.html',
  styleUrl: './libro.css',
})
export class LibroComponent implements OnInit {

  libros: Libro[] = [];
  autores: Autor[] = [];
  categorias: Categoria[] = [];
  libro: Libro = {} as Libro;
  editar: boolean = false;
  idEditar: number | null = null;
  dataSource!: MatTableDataSource<Libro>;
  seleccionarArchivo!: File;
  imagenAnterior: string = '';
  libroSeleccionado: Libro | null = null;

  // ✅ ISBN AGREGADO en las columnas
  mostrarColumnas: string[] = [
    'detalles', 'idLibro', 'titulo', 'editorial', 'edicion',
    'idioma', 'fechaPublicacion', 'numEjemplares', 'precio',
    'iSBN', 'autor', 'categoria', 'acciones'
  ];

  @ViewChild('formularioLibro') formulariolibro!: ElementRef;
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild('modalLibro') modalLibro!: TemplateRef<any>;
  // ✅ CORREGIDO: 'modalDetalles' con D mayúscula, igual que en el HTML
  @ViewChild('modalDetalles') modalDetalles!: TemplateRef<any>;

  private readonly baseUrl = 'http://localhost:8080';

  constructor(
    private libroService: LibroService,
    private autorService: AutorService,
    private categoriaService: CategoriaService,
    private dialog: MatDialog,
    private http: HttpClient,
    private cdr: ChangeDetectorRef  // ✅ AGREGADO
  ) {}

  ngOnInit(): void {
    this.findAll();
    this.cargarAutores();
    this.cargarCategorias();
  }

  findAll(): void {
    this.libroService.findAll().subscribe(data => {
      this.dataSource = new MatTableDataSource(data);
      this.dataSource.paginator = this.paginator;
      this.dataSource.sort = this.sort;
    });
  }

  cargarAutores(): void {
    this.autorService.findAll().subscribe(data => {
      this.autores = data;
    });
  }

  cargarCategorias(): void {
    this.categoriaService.findAll().subscribe(data => {
      this.categorias = data;
    });
  }

  save(): void {
    this.libroService.save(this.libro).subscribe(() => {
      this.libro = {} as Libro;
      this.findAll();
    });
  }

  update(): void {
    if (this.idEditar !== null) {
      this.libroService.update(this.idEditar, this.libro).subscribe(() => {
        this.libro = {} as Libro;
        this.editar = false;
        this.idEditar = null;
        this.findAll();
      });
    }
  }

  delete(): void {
    Swal.fire({
      title: '¿Desea eliminar el libro?',
      text: 'Esta accion no se puede deshacer',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Si, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6'
    }).then((result) => {
      if (result.isConfirmed) {
        this.libroService.delete(this.libro.idLibro).subscribe(() => {
          this.findAll();
          this.libro = {} as Libro;
          Swal.fire('Eliminado', 'El libro ha sido eliminado', 'success');
        });
      } else {
        this.libro = {} as Libro;
      }
    });
  }

  guardarLibro(): void {
    if (this.editar && this.idEditar !== null) {
      this.update();
    } else {
      this.save();
    }
    this.imagenAnterior = '';
    this.dialog.closeAll();
  }

  filtroLibro(event: Event): void {
    const filtro = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filtro.trim().toLocaleLowerCase();
  }

  nombreCompletoAutor(autor: Autor): string {
    return `${autor.nombre} ${autor.apellido}`;
  }

  abrirModal(libro?: Libro): void {
    if (libro) {
      this.libro = { ...libro };
      this.editar = true;
      this.idEditar = libro.idLibro;
    } else {
      this.libro = {} as Libro;
      this.editar = false;
      this.idEditar = null;
    }
    this.imagenAnterior = '';
    this.cdr.detectChanges(); // ✅ Evita ExpressionChangedAfterItHasBeenCheckedError

    this.dialog.open(this.modalLibro, {
      width: '800px',
      disableClose: true
    });
  }

  compareAutores(a1: Autor, a2: Autor): boolean {
    return a1 && a2 ? a1.idAutor === a2.idAutor : a1 === a2;
  }

  compareCategorias(c1: Categoria, c2: Categoria): boolean {
    return c1 && c2 ? c1.idCategoria === c2.idCategoria : c1 === c2;
  }

  onFileSelected(event: any): void {
    this.seleccionarArchivo = event.target.files[0];
  }

  subirImagen(): void {
    if (!this.seleccionarArchivo) {
      Swal.fire('Atención', 'Por favor selecciona una imagen primero', 'warning');
      return;
    }

    const formData = new FormData();
    formData.append('file', this.seleccionarArchivo);

    if (this.libro.portada) {
      formData.append('oldImage', this.libro.portada);
    }

    this.http.post<{ ruta: string }>(`${this.baseUrl}/api/upload-portada`, formData).subscribe(res => {
      // ✅ CORREGIDO: limpia slash inicial para evitar doble // en la URL
      const ruta = res.ruta.startsWith('/') ? res.ruta.substring(1) : res.ruta;
      this.libro.portada = ruta;
      this.imagenAnterior = ruta;
      Swal.fire('Éxito', 'Imagen subida correctamente', 'success');
    });
  }

  // ✅ MÉTODO NUEVO: construye la URL de imagen correctamente
  getImagenUrl(portada: string | undefined | null): string {
    if (!portada) return '';
    const ruta = portada.startsWith('/') ? portada.substring(1) : portada;
    return `${this.baseUrl}/${ruta}`;
  }

  // ✅ CORREGIDO: usa this.modalDetalles (ahora con el nombre correcto)
  abrirModalDetalles(libro: Libro): void {
    this.libroSeleccionado = libro;
    this.dialog.open(this.modalDetalles, { width: '500px' });
  }

  cerrarModal(): void {
    this.dialog.closeAll();
    this.libroSeleccionado = null;
  }
}