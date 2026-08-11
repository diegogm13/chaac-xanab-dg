# CHAAC XANAB - Tienda de Zapatos Deportivos

Plataforma de comercio electrónico desarrollada con Angular para la venta de zapatos deportivos de alta calidad. CHAAC XANAB ofrece una experiencia de compra intuitiva con diferentes categorías de productos deportivos adaptados a las necesidades de atletas y entusiastas del deporte.

## Acerca del Proyecto

CHAAC XANAB es una tienda digital especializada en la venta de zapatos deportivos. La aplicación proporciona un catálogo organizado de productos, permitiendo a los usuarios explorar diferentes categorías, buscar productos específicos y acceder a información detallada de cada artículo.

### Características Principales

- Catálogo de productos organizados por categorías
- Sistema de búsqueda de productos
- Información detallada de cada producto incluyendo nombre, precio, imagen y descripción
- Interfaz responsiva y moderna
- Menú de enlaces externos para redes sociales y otros recursos

## Vistas y Componentes

### Vistas Principales

1. **Vista Principal (Home)**
   - Página de inicio que muestra las categorías de productos disponibles
   - Opciones de búsqueda para encontrar productos específicos
   - Catálogo de zapatos deportivos organizados por tipo

2. **Vista de Categorías**
   - Running: Zapatos diseñados para correr largas distancias con máximo confort y tecnología de amortiguación
   - Básquetbol: Zapatos para jugar básquetbol con soporte y estabilidad en la cancha
   - Lifestyle: Zapatos deportivos con estilo urbano para uso casual y diario

### Componentes

- **App Component**: Componente raíz que gestiona la lógica principal de la aplicación, incluyendo categorías de productos y funcionalidad de búsqueda
- **External Links Menu**: Componente que muestra enlaces externos a redes sociales y otros recursos relacionados con la marca

## Estructura de Carpetas

```
chaac-xanab-dg/
├── src/
│   ├── app/
│   │   ├── app.ts / .html / .css       # Componente raíz: header, menú hamburguesa, tema oscuro/claro
│   │   ├── app.routes.ts                # Rutas de la aplicación
│   │   ├── app.config.ts                # Configuración/providers de la app (HttpClient, router, etc.)
│   │   │
│   │   ├── Components/                  # Una carpeta por vista/pantalla
│   │   │   ├── home/                    # Página principal: catálogo, buscador, mapa de ubicación
│   │   │   ├── categoria/               # Vista de una categoría (Running, Básquetbol, Lifestyle...)
│   │   │   ├── carrito/                 # Carrito de compras
│   │   │   ├── compra-final/            # Checkout / confirmación de compra
│   │   │   ├── mis-compras/             # Historial de compras del usuario
│   │   │   ├── contacto/                # Formulario de contacto (envía correo real)
│   │   │   ├── login/ · registro/       # Autenticación (incluye login con llave de acceso/passkey)
│   │   │   ├── perfil/                  # Datos del usuario
│   │   │   ├── verify-email/            # Verificación de correo
│   │   │   ├── terminos-uso/            # Términos y condiciones
│   │   │   └── admin/                   # Panel de administración
│   │   │       ├── admin-dashboard/     # Estadísticas y gráficas (KPIs, donut charts)
│   │   │       └── donut-chart/         # Componente reutilizable de gráfica de dona
│   │   │
│   │   ├── Services/                    # Toda la comunicación con el backend vive aquí
│   │   │   ├── products.service.ts      # Productos, categorías y búsqueda (/api/productos, /api/busqueda...)
│   │   │   ├── auth.service.ts          # Login/registro/sesión
│   │   │   ├── webauthn.service.ts      # Login con passkey
│   │   │   ├── cart.service.ts          # Estado del carrito
│   │   │   ├── compras.service.ts       # Checkout e historial
│   │   │   ├── contacto.service.ts      # Envío del formulario de contacto
│   │   │   ├── admin.service.ts         # Endpoints exclusivos de administrador
│   │   │   ├── search.service.ts        # Lógica de búsqueda en vivo
│   │   │   └── theme.service.ts         # Modo oscuro/claro
│   │   │
│   │   ├── guards/                      # auth.guard (requiere sesión) y admin.guard (requiere rol admin)
│   │   ├── interceptors/                # auth.interceptor: agrega el token JWT a cada petición
│   │   ├── models/                      # Interfaces TypeScript (Product, ExternalProduct, etc.)
│   │   └── utils/                       # Utilidades (ej. política de contraseñas)
│   │
│   └── assets/                          # Imágenes: logo, fotos de categorías, hero
│
├── proxy.conf.json                      # En desarrollo local, reenvía /api/* a http://localhost:3000
└── vercel.json                          # En producción, reenvía /api/* al backend desplegado
```

## ¿Qué hay detrás? (el backend)

Este proyecto es **solo la interfaz**: no tiene base de datos ni lógica de negocio propia. Todo lo que ves (productos, precios, login, carrito, búsqueda, envío de correos) lo resuelve un backend separado hecho con **NestJS**, en el proyecto hermano `backend-chaac-xanab`.

La comunicación funciona así:

1. Los componentes/servicios de Angular llaman rutas relativas como `this.http.get('/api/productos')` — nunca apuntan directo a una URL del backend.
2. En **desarrollo**, `proxy.conf.json` intercepta esas llamadas y las reenvía a `http://localhost:3000` (donde corre Nest en local).
3. En **producción (Vercel)**, `vercel.json` hace lo mismo pero contra el backend ya desplegado (`backend-chaac-xanab.vercel.app`).

Así, desde el punto de vista del navegador, frontend y backend parecen el mismo dominio (evita problemas de CORS), aunque en realidad son dos proyectos de Vercel independientes.

Dentro del backend, cada carpeta de `src/` es un módulo de Nest con una responsabilidad clara (auth, productos, compras, admin, etc.), y el buscador combina tres motores en cascada: **Elasticsearch/Bonsai** (búsqueda inteligente con sinónimos) → **Supabase** (búsqueda de texto simple, si Elasticsearch no está disponible) → **Channel3** (catálogo externo de otras tiendas, solo zapatos).

### Estructura de carpetas del backend (`backend-chaac-xanab/`)

```
backend-chaac-xanab/
├── api/
│   └── index.ts                 # Punto de entrada para Vercel (envuelve la app de Nest como función serverless)
│
├── src/
│   ├── main.ts                  # Arranque de Nest en local (helmet, CORS, prefijo /api, ValidationPipe)
│   ├── app.module.ts             # Módulo raíz: importa y conecta todos los módulos de abajo
│   │
│   ├── supabase/                 # Cliente de Supabase (conexión a la base de datos Postgres)
│   ├── auth/                     # Login, registro, JWT, guards de autenticación y de roles
│   │   ├── decorators/           # @CurrentUser, @Roles
│   │   ├── dto/                  # Validación de login/registro/perfil
│   │   ├── guards/                # JwtAuthGuard, RolesGuard
│   │   └── strategies/            # Estrategia JWT de Passport
│   ├── webauthn/                 # Login/registro con llave de acceso (passkey / huella / Windows Hello)
│   ├── roles/                    # Gestión de roles de usuario
│   │
│   ├── productos/                 # CRUD público de productos (catálogo)
│   ├── categorias/                # CRUD público de categorías (Running, Básquetbol, Lifestyle, etc.)
│   ├── compras/                   # Carrito → checkout → historial de compras
│   ├── admin/                     # Todo lo que solo puede tocar un admin: productos, categorías, compras, usuarios
│   │   └── dto/
│   ├── bitacora/                  # Registro de actividad/auditoría (quién hizo qué y cuándo)
│   │
│   ├── busqueda/                  # Orquesta el buscador: intenta Elasticsearch → Supabase → Channel3, en ese orden
│   │   └── dto/
│   ├── elasticsearch/             # Búsqueda inteligente: sinónimos, fuzzy search, boosting por marca/género/color
│   ├── channel3/                  # Búsqueda de productos en tiendas externas (Nike, Vans, etc.) vía Channel3 API
│   │
│   ├── contacto/                  # Formulario de contacto (/contacto en el frontend)
│   │   └── dto/
│   ├── email/                     # Envío de correos reales por Gmail SMTP (nodemailer)
│   ├── cloudinary/                # Subida/gestión de imágenes de producto
│   ├── links-externos/            # Links a redes sociales / recursos externos que muestra el menú
│   ├── cache/                     # Caché en memoria para respuestas frecuentes
│   ├── common/                    # Utilidades compartidas (ej. obtener IP real del cliente)
│   ├── database/                  # Scripts .sql de migración de la base de datos
│   └── seed/                      # Script para crear el usuario admin inicial
│
├── docker-compose.elasticsearch.yml  # Elasticsearch local para desarrollo (en producción se usa Bonsai.io)
├── vercel.json                    # Config de despliegue: todo el tráfico va a api/index.ts
├── .env.example                   # Lista de todas las variables de entorno necesarias, documentadas
└── .env                           # Credenciales reales (nunca se sube al repositorio)
```

Detalle completo (incluyendo cómo está diseñada la degradación segura de cada integración externa) en el `README.md` del propio backend.

## Instrucciones de Desarrollo

### Servidor de Desarrollo

Para iniciar el servidor de desarrollo local, ejecuta:

```bash
ng serve
```

Una vez que el servidor esté corriendo, abre tu navegador y navega a `http://localhost:4200/`. La aplicación se recargará automáticamente cuando modificques los archivos fuente.

### Generación de Componentes

Para generar un nuevo componente, ejecuta:

```bash
ng generate component component-name
```

Para ver una lista completa de esquemas disponibles, ejecuta:

```bash
ng generate --help
```

## Compilación

Para compilar el proyecto, ejecuta:

```bash
ng build
```

Esto compilará el proyecto y almacenará los artefactos de compilación en el directorio `dist/`. Por defecto, la compilación de producción optimiza la aplicación para rendimiento y velocidad.

## Pruebas Unitarias

Para ejecutar pruebas unitarias con [Vitest](https://vitest.dev/), utiliza el siguiente comando:

```bash
ng test
```

## Pruebas End-to-End

Para pruebas end-to-end, ejecuta:

```bash
ng e2e
```

Angular CLI no incluye un framework de testing end-to-end por defecto. Puedes elegir uno que se adapte a tus necesidades.

## Recursos Adicionales

Para más información sobre Angular CLI, incluyendo referencias de comandos detalladas, visita la página de [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli).
