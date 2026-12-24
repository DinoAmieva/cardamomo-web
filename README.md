# Cardamomo Garden: interfaz web

Panel para la operación diaria de una cafetería: inventario, menú, órdenes, comandas, reservaciones y reportes. Está hecho con Vue 3, Vite y Pinia, y consume una API propia en Spring Boot que vive en un repositorio aparte.

## Funciones

- **Inventario:** insumos, entradas de stock, historial de movimientos, proveedores, categorías y unidades de medida.
- **Menú:** productos y receta de cada uno.
- **Servicio:** creación y edición de órdenes, pantalla de comandas y reservaciones.
- **Administración:** reportes de ventas y costos, y gestión de usuarios.

La interfaz se adapta al rol. Los empleados no ven las secciones de administración, y la API valida los permisos por su cuenta.

## Tecnologías

Vue 3, Vue Router, Pinia, Axios, Vite, ESLint, Oxlint y Prettier.

## Ejecución local

Necesitas Node 20.19 o superior (o 22.12 en adelante) y la API en ejecución.

```bash
npm install
cp .env.example .env.local
npm run dev
```

`VITE_API_URL` indica la dirección de la API, sin `/api/v1`. Todo lo que empieza con `VITE_` es visible en el navegador, así que no guardes claves ahí.

## Estructura

```
src/
├── views/        Pantallas
├── components/   Diseño general y piezas reutilizables
├── stores/       Estado con Pinia
├── services/     Cliente de la API
└── router/       Rutas y control de acceso por rol
```

## Autor

Dino Amieva · [GitHub](https://github.com/DinoAmieva) · [LinkedIn](https://www.linkedin.com/in/dino-amieva-191954438/)
