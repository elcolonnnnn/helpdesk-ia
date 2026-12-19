const bearer = [{ bearerAuth: [] }];
const json = (ref) => ({ 'application/json': { schema: { $ref: `#/components/schemas/${ref}` } } });
const err = (description) => ({ description, content: json('Error') });
const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } };
const common = { 400: err('Datos inválidos'), 401: err('No autenticado'), 403: err('Sin permisos'), 404: err('No encontrado') };

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'HelpDesk IA API',
    version: '1.0.0',
    description: 'API REST de gestión de tickets de soporte con sugerencias de IA. Roles: cliente, agente, admin.',
  },
  servers: [{ url: '/' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: { type: 'object', properties: { code: { type: 'string' }, message: { type: 'string' }, details: { type: 'array', items: { type: 'object' } } } },
        },
      },
      User: {
        type: 'object',
        properties: { id: { type: 'integer' }, nombre: { type: 'string' }, email: { type: 'string' }, rol: { type: 'string', enum: ['cliente', 'agente', 'admin'] } },
      },
      Ticket: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          asunto: { type: 'string' },
          descripcion: { type: 'string' },
          estado: { type: 'string', enum: ['abierto', 'en_proceso', 'resuelto', 'cerrado'] },
          prioridad: { type: 'string', enum: ['baja', 'media', 'alta', 'urgente'] },
          categoria: { type: 'string', nullable: true, enum: ['facturacion', 'soporte_tecnico', 'consulta_general', 'otra'] },
          resumenIA: { type: 'string', nullable: true },
          borradorIA: { type: 'string', nullable: true },
          creadorId: { type: 'integer' },
          agenteId: { type: 'integer', nullable: true },
        },
      },
    },
  },
  paths: {
    '/api/auth/register': {
      post: {
        tags: ['Auth'], summary: 'Registro de cliente (el rol siempre es "cliente")',
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['nombre', 'email', 'password'], properties: { nombre: { type: 'string' }, email: { type: 'string' }, password: { type: 'string', minLength: 8 } } } } } },
        responses: { 201: { description: 'Usuario creado', content: json('User') }, 400: common[400], 409: err('Correo ya registrado') },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'], summary: 'Inicio de sesión: devuelve un JWT',
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string' }, password: { type: 'string' } } } } } },
        responses: { 200: { description: 'Token JWT y usuario' }, 401: err('Credenciales inválidas'), 429: err('Demasiados intentos') },
      },
    },
    '/api/auth/me': { get: { tags: ['Auth'], summary: 'Usuario autenticado', security: bearer, responses: { 200: { description: 'Usuario' }, 401: common[401] } } },
    '/api/tickets': {
      get: {
        tags: ['Tickets'], summary: 'Lista tickets (cliente: propios; agente/admin: todos)', security: bearer,
        parameters: [
          { name: 'estado', in: 'query', schema: { type: 'string', enum: ['abierto', 'en_proceso', 'resuelto', 'cerrado'] } },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
        ],
        responses: { 200: { description: 'Lista paginada' }, 400: common[400], 401: common[401] },
      },
      post: {
        tags: ['Tickets'], summary: 'Crea un ticket (cliente o admin)', security: bearer,
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['asunto', 'descripcion'], properties: { asunto: { type: 'string', minLength: 5, maxLength: 120 }, descripcion: { type: 'string', minLength: 10, maxLength: 4000 } } } } } },
        responses: { 201: { description: 'Ticket creado', content: json('Ticket') }, 400: common[400], 401: common[401], 403: common[403] },
      },
    },
    '/api/tickets/{id}': {
      get: { tags: ['Tickets'], summary: 'Detalle de un ticket con comentarios', security: bearer, parameters: [idParam], responses: { 200: { description: 'Ticket' }, 401: common[401], 404: common[404] } },
      patch: {
        tags: ['Tickets'], summary: 'Cambia estado, prioridad, categoría o agente (agente/admin)', security: bearer, parameters: [idParam],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { estado: { type: 'string' }, prioridad: { type: 'string' }, categoria: { type: 'string' }, agenteId: { type: 'integer' } } } } } },
        responses: { 200: { description: 'Ticket actualizado' }, ...common },
      },
    },
    '/api/tickets/{id}/comments': {
      post: {
        tags: ['Tickets'], summary: 'Agrega un comentario (dueño, agente o admin)', security: bearer, parameters: [idParam],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['contenido'], properties: { contenido: { type: 'string', maxLength: 2000 } } } } } },
        responses: { 201: { description: 'Comentario creado' }, ...common },
      },
    },
    '/api/tickets/{id}/ai-suggestion': {
      post: {
        tags: ['IA'], summary: 'Genera categoría, prioridad, resumen y borrador con IA (agente/admin)', security: bearer, parameters: [idParam],
        responses: { 200: { description: 'Sugerencia validada y guardada en el ticket' }, 401: common[401], 403: common[403], 404: common[404], 429: err('Límite de IA alcanzado'), 502: err('Servicio de IA no disponible o respuesta inválida') },
      },
    },
    '/api/users': { get: { tags: ['Usuarios'], summary: 'Lista usuarios (admin)', security: bearer, responses: { 200: { description: 'Usuarios' }, 401: common[401], 403: common[403] } } },
    '/api/users/{id}/role': {
      patch: {
        tags: ['Usuarios'], summary: 'Cambia el rol de un usuario (admin)', security: bearer, parameters: [idParam],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['rol'], properties: { rol: { type: 'string', enum: ['cliente', 'agente', 'admin'] } } } } } },
        responses: { 200: { description: 'Usuario actualizado' }, ...common },
      },
    },
  },
};
