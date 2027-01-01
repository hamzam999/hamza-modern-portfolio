# CodesLytic Budget

- Categoría: Full-stack y producto
- Estado: en vivo
- Año: 2026
- Tipo de encargo: Construida para un cliente
- Rol: Construida por mí de principio a fin como único desarrollador, para un cliente
- Stack: Next.js, Node.js, PostgreSQL, IndexedDB, Playwright, Docker, GitHub Actions, AWS EC2
- Herramientas usadas: Claude Code
- Enlace: https://app.codeslytic.com
- Página: https://erhamza.tech/es/projects/codeslytic-budget

Una app de presupuestos que sigue funcionando sin internet y sincroniza al volver a estar en línea. Controla el dinero en muchas monedas, repite por sí sola las facturas mensuales y divide los gastos compartidos entre amigos, incluido devolverse el dinero por UPI.

## Aspectos destacados

- Cuentas, categorías anidadas, seguimiento multimoneda, presupuestos mensuales con alertas y proyecciones, transacciones recurrentes en un worker en segundo plano (seguras ante zonas horarias, horario de verano y fin de mes)
- Gastos de grupo al estilo Splitwise (iguales, exactos, por porcentaje, por partes) con redondeo que conserva la suma exacta, simplificación de deudas, liquidaciones y liquidación por UPI
- Motor de sincronización offline first (IndexedDB, bandeja de salida idempotente, fusión a nivel de campo, bandeja de conflictos) y una PWA instalable con trabajo de WCAG 2.2
- Dinero almacenado como unidades menores enteras con un núcleo de dominio compartido en TypeScript; tokens de refresco rotativos, Argon2, comprobaciones CSRF y control de acceso multiinquilino (aislamiento de datos por usuario)
- CI/CD con GitHub Actions y despliegue con Docker en AWS EC2 con reversión automática

## Resultados

- Más de 1.500 casos de prueba unitarios y de integración y más de 160 E2E (indicado por el propietario)

Por Mohammad Hamza: https://erhamza.tech/es
