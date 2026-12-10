import type { LegalDoc } from './types'

// TEXTO DE PLANTILLA. Debe revisarlo un abogado con licencia en Florida antes de publicarse.
// La versión en inglés es la que prevalece en caso de diferencias.
export const es: Record<string, LegalDoc> = {
  privacy: {
    title: 'Política de Privacidad',
    intro: 'Esta política explica qué información personal recoge {brand} ("nosotros") a través de este sitio web, para qué la usamos y qué opciones tienes. Aplica a quienes visitan el sitio y a quienes nos contactan por un evento.',
    sections: [
      { h: 'Quiénes somos', p: ['{legalName}, que opera como {brand}, con sede en {state}, {country}. Dirección comercial: {address}. Contacto para temas de privacidad: {email}.'] },
      { h: 'Información que recogemos', p: [
        'La que nos das al enviar el formulario de contacto:',
        '- Nombre, correo electrónico y, si quieres, teléfono',
        '- Tipo de evento, fecha aproximada, número estimado de invitados y tu mensaje',
        '- Tu aceptación de esta política y la fecha en que la diste',
        'Información técnica: nuestro proveedor de alojamiento registra datos necesarios para mostrar y proteger el sitio, como la dirección IP, el navegador y la hora de la visita. Guardamos un código cifrado de un solo sentido de la IP junto a los mensajes para evitar abusos. No usamos cookies de publicidad ni de analítica salvo que las aceptes (ver Política de Cookies).',
      ] },
      { h: 'Para qué la usamos', p: [
        '- Para responder a tu solicitud y planificar tu evento si nos contratas',
        '- Para conservar el registro de nuestras comunicaciones',
        '- Para proteger el sitio contra spam y abusos',
        '- Para cumplir obligaciones legales',
        'No te enviaremos correos de marketing salvo que lo pidas. Cualquier correo comercial nos identificará, incluirá nuestra dirección postal y una forma sencilla de darte de baja, como exige la ley CAN-SPAM.',
      ] },
      { h: 'Con quién la compartimos', p: [
        'No vendemos ni compartimos tu información personal para publicidad, y no lo hemos hecho en los últimos 12 meses.',
        'Usamos proveedores que tratan los datos solo según nuestras instrucciones:',
        '- Cloudflare (alojamiento y seguridad del sitio)',
        '- Supabase (base de datos segura donde se guardan los mensajes)',
        '- Resend y Gmail de Google (entrega del mensaje a nuestro correo)',
        'Si nos contratas, compartimos con los proveedores del evento (lugar, floristería, catering) solo los datos que necesitan. Podemos revelar información si la ley lo exige.',
      ] },
      { h: 'Cuánto tiempo la guardamos', p: ['Las solicitudes que no se convierten en contrato se eliminan a los 24 meses. Los datos de clientes se conservan mientras dure el contrato y lo que exijan las normas fiscales y legales (en general, hasta 7 años).'] },
      { h: 'Seguridad', p: ['Los datos viajan cifrados (HTTPS) y se guardan con acceso restringido al personal autorizado. Ningún sistema es 100 % seguro; si ocurre una brecha que afecte tu información, te avisaremos según la ley de Florida (sección 501.171 de los Estatutos de Florida).'] },
      { h: 'Tus opciones y derechos', p: [
        'Puedes pedirnos acceder, corregir o borrar tu información, o que dejemos de contactarte, escribiendo a {email}. Respondemos en un máximo de 45 días.',
        'Residentes de California: tienen los derechos de la ley CCPA/CPRA, incluidos conocer, borrar, corregir y oponerse a la venta o al uso compartido. No vendemos ni compartimos información personal.',
        'Visitantes de la Unión Europea o el Reino Unido: tratamos tus datos con tu consentimiento (formulario y cookies opcionales) y por nuestro interés legítimo en responderte. Puedes reclamar ante tu autoridad de protección de datos. Los datos se tratan en Estados Unidos.',
        'No te trataremos de forma distinta por ejercer tus derechos.',
      ] },
      { h: 'Do Not Track y Global Privacy Control', p: ['No te rastreamos en otros sitios. Respetamos la señal Global Privacy Control (GPC) como una solicitud para rechazar las cookies opcionales.'] },
      { h: 'Menores', p: ['Este sitio no está dirigido a menores de 13 años y no recogemos sus datos a sabiendas (ley COPPA). Cuando organizamos un cumpleaños infantil o una quinceañera, tratamos solo con el padre, la madre o el tutor.'] },
      { h: 'Cambios', p: ['Publicaremos cualquier cambio en esta página con una nueva fecha de vigencia.'] },
    ],
  },
  terms: {
    title: 'Términos de Uso',
    intro: 'Al usar este sitio web aceptas estos términos. Léelos con atención.',
    sections: [
      { h: 'Sobre nosotros', p: ['Este sitio lo opera {legalName}, que funciona como {brand}, en {state}, {country}. Contacto: {email}. Dirección comercial: {address}.'] },
      { h: 'Uso del sitio', p: ['Puedes usar el sitio con fines personales y no comerciales: conocer nuestros servicios y contactarnos. Te comprometes a no usarlo de forma indebida, enviar spam, intentar accesos no autorizados ni interferir con su funcionamiento.'] },
      { h: 'Información del sitio', p: ['El contenido es informativo. Los servicios, la disponibilidad y los precios solo se confirman en una propuesta o contrato escrito firmado por ambas partes. Las fotografías son ilustrativas y pueden no corresponder a eventos realizados por nosotros.'] },
      { h: 'Propiedad intelectual', p: ['El nombre {brand}, el logotipo, los textos, el diseño y las imágenes nos pertenecen o tenemos licencia para usarlos, y no pueden copiarse ni usarse sin permiso escrito.'] },
      { h: 'Una solicitud no es una reserva', p: ['Enviar el formulario no crea un contrato ni reserva una fecha. La reserva existe solo cuando se firma el contrato de servicios y se paga el anticipo que corresponda.'] },
      { h: 'Enlaces a otros sitios', p: ['No somos responsables del contenido ni de las prácticas de privacidad de los sitios enlazados.'] },
      { h: 'Exención y limitación de responsabilidad', p: ['El sitio se ofrece "tal cual". En la medida máxima que permita la ley, no respondemos por daños indirectos derivados de su uso. Nada en estos términos limita los derechos que te da la ley de Florida sobre prácticas comerciales engañosas y desleales (FDUTPA) u otras leyes irrenunciables.'] },
      { h: 'Ley aplicable', p: ['Estos términos se rigen por las leyes del Estado de {state}. Cualquier disputa se resolverá ante los tribunales estatales o federales del {county}, {state}.'] },
      { h: 'Cambios', p: ['Podemos actualizar estos términos; la fecha de vigencia indica la última versión.'] },
    ],
  },
  cookies: {
    title: 'Política de Cookies',
    intro: 'Las cookies y tecnologías parecidas (como el almacenamiento local) son pequeños datos que se guardan en tu navegador. Aquí ves cuáles usa este sitio y cómo controlarlas.',
    sections: [
      { h: 'Estrictamente necesarias', p: [
        'Siempre activas, porque el sitio no funciona bien sin ellas. No te rastrean.',
        '- heravel-consent (almacenamiento local): recuerda tus preferencias de cookies, 12 meses',
        '- heravel-lang (almacenamiento local): recuerda el idioma elegido, hasta que lo borres',
        '- Cookies de seguridad de Cloudflare (como __cf_bm), solo cuando hace falta frenar bots, hasta 30 minutos',
      ] },
      { h: 'Analítica', p: ['Por ahora no se usan. Si en el futuro añadimos analítica respetuosa con la privacidad, solo se cargará después de que la aceptes aquí.'] },
      { h: 'Marketing', p: ['No se usan. No tenemos píxeles de publicidad ni rastreadores de redes sociales.'] },
      { h: 'Fuentes y terceros', p: ['Las tipografías se sirven desde nuestro propio sitio, así que al cargar una página no se envía ninguna solicitud a terceros.'] },
      { h: 'Cómo cambiar tus preferencias', p: ['Puedes cambiarlas cuando quieras con "Preferencias de cookies" al pie de cada página, o borrando los datos del sitio en tu navegador. Respetamos la señal Global Privacy Control (GPC).'] },
    ],
  },
  accessibility: {
    title: 'Declaración de Accesibilidad',
    intro: 'En {brand} queremos que todas las personas puedan usar este sitio, incluidas las personas con discapacidad.',
    sections: [
      { h: 'Nuestro objetivo', p: ['Buscamos cumplir las Pautas de Accesibilidad para el Contenido Web (WCAG) 2.1, nivel AA, el estándar de referencia bajo la ley ADA de Estados Unidos.'] },
      { h: 'Lo que hacemos', p: [
        '- Colores de texto y fondo con contraste legible',
        '- Navegación completa con teclado y foco visible',
        '- Etiquetas en todos los campos del formulario y títulos de página descriptivos',
        '- Animaciones que se desactivan si tu dispositivo pide reducir el movimiento',
        '- Páginas que se adaptan a celulares, tabletas y zoom de hasta 200 %',
      ] },
      { h: 'Comentarios', p: ['Si encuentras una barrera o necesitas la información en otro formato, escríbenos a {email}. Respondemos en un máximo de 5 días hábiles y te ofreceremos otra forma de acceder a la información o al servicio.'] },
      { h: 'Mejora continua', p: ['Revisamos el sitio con regularidad y cada vez que añadimos contenido. Última revisión: {effectiveDate}.'] },
    ],
  },
  notice: {
    title: 'Aviso Legal',
    intro: 'Identificación del titular de este sitio web y condiciones generales de su contenido.',
    sections: [
      { h: 'Titular del sitio', p: [
        '- Razón social: {legalName}, que opera como {brand}',
        '- Dirección comercial: {address}',
        '- Correo: {email}',
        '- Teléfono: {phone}',
        '- Sitio web: {website}',
        '- Jurisdicción: {county}, {state}, {country}',
      ] },
      { h: 'Finalidad del sitio', p: ['Este sitio presenta los servicios de planificación y diseño de eventos de {brand} y permite contactarnos o solicitar una cotización. No vende productos en línea.'] },
      { h: 'Propiedad intelectual', p: ['El nombre, el logotipo, los textos, las fotografías y el diseño de este sitio pertenecen a {brand} o se usan con licencia. Su reproducción total o parcial requiere nuestro permiso por escrito.'] },
      { h: 'Responsabilidad sobre el contenido', p: ['Revisamos el contenido de este sitio con cuidado, pero es informativo y puede cambiar sin aviso. Los precios de la calculadora de cotización son aproximados y solo se confirman en una propuesta firmada.'] },
      { h: 'Ley aplicable', p: ['Este sitio y estas condiciones se rigen por las leyes del Estado de {state}, Estados Unidos. Cualquier controversia se resolverá ante los tribunales de {county}, {state}.'] },
    ],
  },
}
