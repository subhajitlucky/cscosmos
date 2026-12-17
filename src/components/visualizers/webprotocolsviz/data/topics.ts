import { CONTENT_SUPPLEMENTS } from './contentSupplements';

export interface DetailedSection {
  title: string;
  content?: string;
  code?: string;
  subItems?: { label: string; description: string }[];
}

export interface Topic {
  id: string;
  name: string;
  path: string;
  lessonStructure: string[];
  content: {
    definition: string;
    analogy?: string;
    syntax?: string;
    detailedSections?: DetailedSection[];
    example?: {
      request?: string;
      response?: string;
      explanation?: string;
      highlights?: string[];
    };
    visualizationType: 'flow' | 'cycle' | 'methods' | 'headers' | 'status' | 'caching' | 'validation' | 'cdn' | 'performance' | 'tls' | 'semantics' | 'cookies' | 'cache-lab' | 'security' | 'multiplexing' | 'realtime' | 'lifecycle' | 'cors';
  };
}

const baseTopics: Topic[] = [
  {
    id: 'http-intro',
    name: 'What is HTTP?',
    path: '/topics/http-intro',
    lessonStructure: ['definition', 'simple analogy', 'basic syntax', 'real example', 'visualization'],
    content: {
      definition: 'HTTP (Hypertext Transfer Protocol) is the standardized language of the web. It is the "glue" that allows your browser to talk to servers anywhere in the world.',
      analogy: 'Imagine ordering a pizza. You (the client) call the shop (the server) and say "I want a Pepperoni" (the request). The shop makes it and brings it to your door (the response). The "Protocol" is the agreed-upon way you talk: you use a phone, speak a shared language, and follow a specific order.',
      syntax: 'METHOD /path HTTP/VERSION',
      detailedSections: [
        {
          title: 'How it works',
          content: 'HTTP follows a classic client-server model. A client (like your phone or laptop) opens a connection to a server, sends a message, and waits for a response. HTTP/1.1 keeps connections persistent by default (keep-alive), and HTTP/2 and HTTP/3 multiplex many requests over one connection.'
        },
        {
          title: 'Statelessness',
          content: 'By default, HTTP is "stateless". This means the server doesn\'t remember you from your last request. To "remember" you (like staying logged in), we use things like Cookies or Tokens, which are sent inside HTTP Headers.'
        },
        {
          title: 'Message anatomy',
          content: 'Every HTTP message has the same skeleton: a start line, header fields, an empty line, and an optional body. Requests start with METHOD /path HTTP/version; responses start with HTTP/version status reason-phrase. HTTPS is simply HTTP sent inside an encrypted TLS connection, so eavesdroppers cannot read headers or bodies.',
          code: 'POST /api/users HTTP/1.1\nHost: example.com\nContent-Type: application/json\n\n{"name":"Ada"}\n\nHTTP/1.1 201 Created\nLocation: /api/users/43'
        },
        {
          title: 'HTTP versions at a glance',
          subItems: [
            { label: 'HTTP/1.1 (1997)', description: 'Text-based, persistent keep-alive connections, one in-flight request per connection unless pipelining.' },
            { label: 'HTTP/2 (2015)', description: 'Binary framing and multiplexed streams over one TCP connection with HPACK header compression.' },
            { label: 'HTTP/3 (2022)', description: 'Same HTTP semantics over QUIC/UDP with independent streams, faster handshakes, and connection migration.' }
          ]
        }
      ],
      example: {
        request: 'GET /index.html HTTP/1.1\nHost: example.com',
        response: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<html>...</html>',
        explanation: 'This is the simplest possible exchange. The browser asks for the homepage, and the server says "OK" and hands over the HTML code.'
      },
      visualizationType: 'cycle'
    }
  },
  {
    id: 'request-response',
    name: 'Request–Response Cycle',
    path: '/topics/request-response',
    lessonStructure: ['step-by-step', 'request breakdown', 'response breakdown', 'visualization'],
    content: {
      definition: 'Communication in HTTP is always a two-way street consisting of a Request and a Response. A server never talks unless spoken to first.',
      detailedSections: [
        {
          title: 'The Request Breakdown',
          content: 'Every request contains three main parts:',
          subItems: [
            { label: 'Request Line', description: 'The method (GET), the path (/about), and the version (HTTP/1.1).' },
            { label: 'Headers', description: 'Metadata about the client (e.g., "I am a Chrome browser").' },
            { label: 'Body', description: 'Optional data being sent (used in POST/PUT).' }
          ]
        },
        {
          title: 'The Response Breakdown',
          content: 'The server answers with a similar structure:',
          subItems: [
            { label: 'Status Line', description: 'The version and the status code (e.g., 200 OK).' },
            { label: 'Headers', description: 'Metadata about the server and the data (e.g., "This is an image").' },
            { label: 'Body', description: 'The actual content (HTML, Image, JSON).' }
          ]
        }
      ],
      example: {
        request: 'GET /api/user HTTP/1.1\nAccept: application/json',
        response: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{"id": 1, "name": "John"}',
        explanation: 'The client uses the "Accept" header to say "I only want JSON". The server looks at this and decides if it can provide that format.'
      },
      visualizationType: 'flow'
    }
  },
  {
    id: 'methods',
    name: 'HTTP Methods',
    path: '/topics/methods',
    lessonStructure: ['definition', 'common methods', 'examples', 'comparison'],
    content: {
      definition: 'HTTP methods (also called "verbs") tell the server what you want to do with a resource. Safe methods never change state; idempotent methods can be retried without changing the end result.',
      detailedSections: [
        {
          title: 'Primary Methods',
          content: 'There are several methods, but these four handle 99% of web traffic:',
          subItems: [
            { label: 'GET', description: 'Fetch data. It should NEVER change anything on the server. It\'s like reading a book.' },
            { label: 'POST', description: 'Create data. Used when submitting forms or signing up. It\'s like writing a new page in a book.' },
            { label: 'PUT', description: 'Update data. Replaces an existing resource entirely. It\'s like replacing a whole page.' },
            { label: 'PATCH', description: 'Partially update a resource. Often not idempotent unless the patch document is designed to be.' },
            { label: 'DELETE', description: 'Remove data. Deletes the resource from the server. It\'s like ripping a page out.' },
            { label: 'HEAD / OPTIONS', description: 'HEAD fetches headers only (safe, idempotent). OPTIONS discovers allowed methods or drives CORS preflight.' }
          ]
        },
        {
          title: 'Safe vs Unsafe Methods',
          content: 'Methods like GET and HEAD are "Safe" because they don\'t modify anything. POST, PUT, and DELETE are "Unsafe" because they change the state of the server.'
        },
        {
          title: 'Idempotency (Master Concept)',
          content: 'An operation is "Idempotent" if performing it multiple times has the same result as performing it once. GET, PUT, and DELETE are idempotent. POST is NOT idempotent because sending it twice might create two users!',
        }
      ],
      example: {
        request: 'POST /users HTTP/1.1\nContent-Type: application/json\n\n{"name": "Alice"}',
        explanation: 'Notice that POST has a "Body" (the JSON data). GET requests do not have bodies.',
        highlights: ['GET', 'POST', 'PUT', 'DELETE']
      },
      visualizationType: 'methods'
    }
  },
  {
    id: 'headers-intro',
    name: 'HTTP Headers (Overview)',
    path: '/topics/headers-intro',
    lessonStructure: ['what they are', 'why they exist', 'format', 'visualization'],
    content: {
      definition: 'Headers are the "Settings" of an HTTP message. They allow the client and server to share extra information without putting it in the main content.',
      syntax: 'Header-Name: Value',
      detailedSections: [
        {
          title: 'The Purpose of Headers',
          content: 'Headers handle everything from security and caching to language preferences and cookie management. They are key-value pairs separated by a colon.'
        },
        {
          title: 'Header Categories',
          content: 'RFC 9110 groups headers by role — request, response, and representation metadata (plus custom extension headers):',
          subItems: [
            { label: 'Request Headers', description: 'Client context and preferences (Accept, User-Agent, Authorization).' },
            { label: 'Response Headers', description: 'Server metadata and controls (Cache-Control, ETag, Location).' },
            { label: 'Representation Headers', description: 'Describe the body payload (Content-Type, Content-Length, Content-Encoding).' },
            { label: 'Custom / Extension', description: 'Application-defined headers such as RateLimit or traceparent.' }
          ]
        }
      ],
      example: {
        request: 'User-Agent: Mozilla/5.0\nAccept-Language: en-US',
        explanation: 'The User-Agent header tells the server which browser you are using, so it can serve the best version of the site for your device.'
      },
      visualizationType: 'headers'
    }
  },
  {
    id: 'request-headers',
    name: 'Request Headers',
    path: '/topics/request-headers',
    lessonStructure: ['definition', 'common headers', 'example', 'visualization'],
    content: {
      definition: 'Request headers are sent by the client to give the server context about the user or the environment.',
      detailedSections: [
        {
          title: 'Must-Know Request Headers',
          content: 'These headers are found in almost every request:',
          subItems: [
            { label: 'Host', description: 'MANDATORY. The domain name of the server (e.g., google.com).' },
            { label: 'Accept', description: 'The content types the client understands (e.g., text/html).' },
            { label: 'Authorization', description: 'Used to send credentials like a password or token.' },
            { label: 'Cookie', description: 'Sends previously stored small data back to the server.' }
          ]
        }
      ],
      example: {
        request: 'Host: developer.mozilla.org\nUser-Agent: Mozilla/5.0\nAccept: text/html',
        explanation: 'Without the "Host" header, a modern server hosting multiple websites wouldn\'t know which one you want to visit!'
      },
      visualizationType: 'headers'
    }
  },
  {
    id: 'response-headers',
    name: 'Response Headers',
    path: '/topics/response-headers',
    lessonStructure: ['definition', 'common headers', 'example', 'visualization'],
    content: {
      definition: 'Response headers are sent by the server to describe itself or the data it is returning.',
      detailedSections: [
        {
          title: 'Must-Know Response Headers',
          content: 'These headers help the browser handle the data correctly:',
          subItems: [
            { label: 'Content-Type', description: 'Tells the browser if the data is HTML, CSS, JSON, or an Image.' },
            { label: 'Set-Cookie', description: 'Asks the browser to store a piece of data for the next visit.' },
            { label: 'Location', description: 'Used in redirects to tell the browser "Go to this other URL instead".' },
            { label: 'Server', description: 'Lists the software used by the server (e.g., Nginx, Apache).' }
          ]
        }
      ],
      example: {
        response: 'Server: Apache\nDate: Sat, 20 Dec 2025\nContent-Type: text/html',
        explanation: 'The "Content-Type" is the most critical header for rendering. Without it, your browser might display a raw code file instead of a beautiful webpage.'
      },
      visualizationType: 'headers'
    }
  },
  {
    id: 'status-codes',
    name: 'Status Codes',
    path: '/topics/status-codes',
    lessonStructure: ['status code categories', 'examples', 'decision-tree visualization'],
    content: {
      definition: 'Status codes are the server\'s way of telling the client: "Here is how your request went". They are 3-digit numbers grouped into five classes.',
      detailedSections: [
        {
          title: 'The Five Classes',
          content: 'The first digit of the code defines its general category:',
          subItems: [
            { label: '1xx (Informational)', description: 'Request received, continuing process.' },
            { label: '2xx (Success)', description: 'The action was successfully received and accepted (e.g., 200 OK).' },
            { label: '3xx (Redirection)', description: 'Further action must be taken (e.g., 301 Moved Permanently).' },
            { label: '4xx (Client Error)', description: 'The request contains bad syntax or cannot be fulfilled (e.g., 404 Not Found).' },
            { label: '5xx (Server Error)', description: 'The server failed to fulfill a valid request (e.g., 500 Internal Server Error).' }
          ]
        }
      ],
      example: {
        response: 'HTTP/1.1 404 Not Found\nContent-Type: text/plain\n\nResource not found',
        explanation: 'A 404 doesn\'t mean the server is broken; it means the server is working perfectly but you asked for a page that doesn\'t exist.'
      },
      visualizationType: 'status'
    }
  },
  {
    id: 'caching-basics',
    name: 'Caching Fundamentals',
    path: '/topics/caching-basics',
    lessonStructure: ['what caching is', 'why caching matters', 'basic flow', 'cache hit vs miss animation'],
    content: {
      definition: 'Caching is the act of storing a copy of a resource to serve it faster later. It is the single most effective way to make websites feel "instant".',
      analogy: 'Imagine you need a hammer from the hardware store (the server) which is 30 mins away. After you use it, you put it in your toolbox (the cache). Next time you need it, you just reach into the toolbox in 1 second instead of driving for 30 mins.',
      detailedSections: [
        {
          title: 'The Benefits',
          content: 'Caching reduces bandwidth costs, lowers server load, and dramatically improves the user experience by eliminating network latency.'
        },
        {
          title: 'Cache Hit vs Miss',
          content: 'When the browser finds a valid copy in its storage, it\'s a "Cache Hit". If it doesn\'t find it or the copy is too old, it\'s a "Cache Miss" and it must go to the server.',
        }
      ],
      visualizationType: 'caching'
    }
  },
  {
    id: 'cache-control',
    name: 'Cache-Control Header',
    path: '/topics/cache-control',
    lessonStructure: ['directives explanation', 'syntax', 'examples', 'cache behavior visualization'],
    content: {
      definition: 'The Cache-Control header is the "Remote Control" for caching. The server uses it to tell the browser exactly how long to keep a file and when to throw it away.',
      syntax: 'Cache-Control: directive, max-age=seconds',
      detailedSections: [
        {
          title: 'Common Directives',
          content: 'You can combine multiple directives to get the exact behavior you want:',
          subItems: [
            { label: 'max-age', description: 'The time in seconds the file is considered "fresh" (e.g., 3600 for one hour).' },
            { label: 'no-store', description: 'Do not save this file EVER. Use for sensitive data like bank info.' },
            { label: 'no-cache', description: 'You can save it, but you MUST ask the server if it changed before using it.' },
            { label: 'public / private', description: 'Tells shared caches (CDNs) if they are allowed to store it or if it\'s just for the user.' }
          ]
        }
      ],
      example: {
        response: 'Cache-Control: public, max-age=31536000',
        explanation: 'The value 31536000 is one year in seconds. This is common for files that never change, like a specific version of a logo or CSS file.'
      },
      visualizationType: 'caching'
    }
  },
  {
    id: 'etag-last-modified',
    name: 'ETag & Last-Modified',
    path: '/topics/etag-last-modified',
    lessonStructure: ['conditional requests', 'validation flow', '304 response visualization'],
    content: {
      definition: 'Validation headers allow the client to say: "I have an old copy of this file. Has it changed?". This saves bandwidth by not downloading the same data twice.',
      detailedSections: [
        {
          title: 'ETag (Entity Tag)',
          content: 'An ETag is a unique fingerprint (hash) of a file. If the file content changes, the fingerprint changes.'
        },
        {
          title: 'The Validation Flow',
          content: '1. Server sends file with ETag: "v1".\n2. Browser saves file and ETag.\n3. Next time, Browser sends If-None-Match: "v1".\n4. Server compares ETags. If they match, it sends "304 Not Modified" (no body!).'
        }
      ],
      example: {
        request: 'If-None-Match: "33a64df551425fcc55e4d42a148795d9f25f89d4"',
        response: 'HTTP/1.1 304 Not Modified',
        explanation: 'A 304 response is tiny because it contains no body. It simply tells the browser "Your old copy is still perfect, keep using it".'
      },
      visualizationType: 'validation'
    }
  },
  {
    id: 'browser-vs-cdn',
    name: 'Browser Cache vs CDN Cache',
    path: '/topics/browser-vs-cdn',
    lessonStructure: ['differences', 'request routing', 'multi-layer cache visualization'],
    content: {
      definition: 'Caching happens at multiple layers between you and the origin server. Understanding where your data is coming from is key to debugging performance.',
      detailedSections: [
        {
          title: 'Browser Cache (Private)',
          content: 'This is on your personal device. Only you can access it. It\'s the fastest layer because no network is required.'
        },
        {
          title: 'CDN Cache (Shared)',
          content: 'A CDN (Content Delivery Network) is a network of servers around the world. It stores copies of the origin server\'s data so that a user in Tokyo doesn\'t have to wait for a server in New York.'
        }
      ],
      visualizationType: 'cdn'
    }
  },
  {
    id: 'https',
    name: 'HTTPS & SSL/TLS',
    path: '/topics/https',
    lessonStructure: ['definition', 'encryption', 'handshake', 'visualization'],
    content: {
      definition: 'HTTPS is HTTP sent over TLS. TLS authenticates the server with an X.509 certificate, negotiates ephemeral keys, and encrypts and authenticates every byte in transit.',
      analogy: 'HTTP is like sending a postcard—anyone who touches it can read it. HTTPS is like putting that postcard in a titanium safe that only you and the recipient have the key to.',
      detailedSections: [
        {
          title: 'The Handshake',
          content: 'Before any data is sent, the client and server perform a "Handshake". They agree on a secret code (encryption key) to use for the rest of the session.'
        },
        {
          title: 'Certificates',
          content: 'How do you know google.com is actually Google? They provide a Digital Certificate issued by a trusted third party (Certificate Authority).'
        }
      ],
      visualizationType: 'tls'
    }
  },
  {
    id: 'cookies',
    name: 'Cookies & State',
    path: '/topics/cookies',
    lessonStructure: ['statelessness', 'how cookies work', 'sessions', 'visualization'],
    content: {
      definition: 'By itself, HTTP has no memory. Cookies are small pieces of data that the server asks the browser to "hold onto" so it can recognize the user later.',
      detailedSections: [
        {
          title: 'The "Stateless" Problem',
          content: 'Stateless means the server treats every request as if it’s from a total stranger. To fix this, we use the "Set-Cookie" header.'
        },
        {
          title: 'Cookie Workflow',
          subItems: [
            { label: 'Step 1', description: 'User logs in.' },
            { label: 'Step 2', description: 'Server sends a response with "Set-Cookie: session_id=abc".' },
            { label: 'Step 3', description: 'Browser saves that cookie.' },
            { label: 'Step 4', description: 'On the next visit, the browser automatically sends "Cookie: session_id=abc".' }
          ]
        }
      ],
      example: {
        request: 'GET /profile HTTP/1.1\nCookie: user_id=123; theme=dark',
        response: 'HTTP/1.1 200 OK\nSet-Cookie: last_visit=2025-12-20',
        explanation: 'The browser "remembers" the user_id from a previous visit and sends it back automatically. The server then updates the last_visit time.'
      },
      visualizationType: 'cookies'
    }
  },
  {
    id: 'cors-security',
    name: 'CORS & Web Security Headers',
    path: '/topics/cors-security',
    lessonStructure: ['same-origin policy', 'preflight OPTIONS', 'CORS headers', 'security headers'],
    content: {
      definition: 'CORS (Cross-Origin Resource Sharing) is a browser security mechanism that governs whether client-side JavaScript from one origin is permitted to access resources from a different origin.',
      analogy: 'Like passport control at an international border: when your JavaScript tries to access another domain’s private data, the browser asks the destination server: "Do you explicitly authorize visitors from this origin?"',
      syntax: 'Origin: https://app.example.com\nAccess-Control-Allow-Origin: https://app.example.com',
      detailedSections: [
        {
          title: 'Same-Origin Policy (SOP) vs CORS',
          content: 'The browser Same-Origin Policy forbids scripts from reading responses from a differing scheme, host, or port. CORS provides the HTTP headers that allow servers to declare safe exceptions.'
        },
        {
          title: 'Preflight OPTIONS Requests',
          subItems: [
            { label: 'Trigger', description: 'Non-simple requests (methods like PUT/DELETE or custom headers like Authorization) trigger an automated preflight.' },
            { label: 'OPTIONS check', description: 'The browser sends OPTIONS with Access-Control-Request-Method and Access-Control-Request-Headers.' },
            { label: 'Server Response', description: 'The server returns Access-Control-Allow-Origin, Allow-Methods, Allow-Headers, and Max-Age cache duration.' }
          ]
        },
        {
          title: 'Essential Web Security Headers',
          subItems: [
            { label: 'CSP (Content-Security-Policy)', description: 'Prevents XSS and data injection attacks by restricting allowed sources for scripts, images, and styles.' },
            { label: 'HSTS (Strict-Transport-Security)', description: 'Directs browsers to automatically upgrade all future requests to HTTPS for a declared time.' },
            { label: 'X-Content-Type-Options: nosniff', description: 'Stops browsers from MIME-sniffing responses away from the declared Content-Type.' }
          ]
        }
      ],
      example: {
        request: 'OPTIONS /api/data HTTP/1.1\nOrigin: https://app.client.com\nAccess-Control-Request-Method: DELETE',
        response: 'HTTP/1.1 204 No Content\nAccess-Control-Allow-Origin: https://app.client.com\nAccess-Control-Allow-Methods: GET, POST, DELETE\nAccess-Control-Max-Age: 86400',
        explanation: 'The browser pre-clears authorization before executing the destructive DELETE method. The server grants permission and caches the verdict for 24 hours.'
      },
      visualizationType: 'cors'
    }
  },
  {
    id: 'http2-http3',
    name: 'HTTP/2, HTTP/3 & QUIC',
    path: '/topics/http2-http3',
    lessonStructure: ['binary framing', 'multiplexing', 'head-of-line blocking', 'QUIC over UDP'],
    content: {
      definition: 'HTTP/2 introduced binary framing and multiplexed streams over a single TCP connection. HTTP/3 transitions transport to UDP-based QUIC, eliminating TCP Head-of-Line blocking and enabling 0-RTT handshakes.',
      analogy: 'HTTP/1.1 is single-lane road traffic with red lights. HTTP/2 is a high-speed multi-car train on a single railway track (if one train car derails, all cars halt). HTTP/3 is a fleet of independent drones over UDP—if one drone encounters turbulence, every other drone flies uninterrupted.',
      detailedSections: [
        {
          title: 'HTTP/2 Core Capabilities',
          subItems: [
            { label: 'Binary Framing', description: 'Plaintext lines are replaced by structured binary frames (HEADERS, DATA, SETTINGS, RST_STREAM).' },
            { label: 'Multiplexing', description: 'Multiple bidirectional request and response streams interleave simultaneously over a single TCP connection.' },
            { label: 'HPACK Compression', description: 'Static and dynamic tables compress repetitive headers, dramatically reducing metadata byte overhead.' }
          ]
        },
        {
          title: 'HTTP/3 & QUIC Innovations',
          subItems: [
            { label: 'UDP-Based QUIC', description: 'Eliminates TCP transport-layer Head-of-Line blocking; packet loss on stream A never stalls stream B.' },
            { label: '0-RTT Handshakes', description: 'Returning clients transmit encrypted request payloads within the very first packet flight.' },
            { label: 'Connection Migration', description: 'Connections are tracked with 64-bit Connection IDs, allowing seamless roaming between Wi-Fi and 5G cellular without reconnecting.' }
          ]
        }
      ],
      visualizationType: 'multiplexing'
    }
  },
  {
    id: 'websockets-sse',
    name: 'WebSockets & Server-Sent Events',
    path: '/topics/websockets-sse',
    lessonStructure: ['http upgrade', 'full-duplex framing', 'server-sent events', 'protocol comparison'],
    content: {
      definition: 'WebSockets provide full-duplex, bidirectional communication over a single persistent TCP socket. Server-Sent Events (SSE) offer lightweight, unidirectional push streaming over standard HTTP.',
      analogy: 'HTTP is mailing letters back and forth. Server-Sent Events is tuning into an ongoing FM radio transmission. WebSockets is an open telephone call where both parties can talk and listen simultaneously with zero delay.',
      syntax: 'GET /chat HTTP/1.1\nUpgrade: websocket\nConnection: Upgrade\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==',
      detailedSections: [
        {
          title: 'The WebSocket Protocol Upgrade',
          content: 'Clients initiate an HTTP handshake with "Connection: Upgrade" and "Upgrade: websocket". Upon receiving "101 Switching Protocols", both sides switch to low-overhead binary/text framing.'
        },
        {
          title: 'WebSockets vs Server-Sent Events (SSE)',
          subItems: [
            { label: 'Directionality', description: 'WebSockets is full-duplex (two-way); SSE is unidirectional (server-to-client only).' },
            { label: 'Reconnection & Proxying', description: 'SSE uses standard HTTP text/event-stream with native auto-reconnection and standard proxy support; WebSockets requires custom reconnection logic.' },
            { label: 'Ideal Workloads', description: 'Use SSE for LLM AI token streaming and news tickers; use WebSockets for real-time multiplayer gaming and collaborative editors.' }
          ]
        }
      ],
      example: {
        request: 'GET /feed HTTP/1.1\nAccept: text/event-stream',
        response: 'HTTP/1.1 200 OK\nContent-Type: text/event-stream\nCache-Control: no-cache\n\nevent: update\ndata: {"price": 105.4}',
        explanation: 'Server-Sent Events streaming real-time JSON payload updates to the browser over a persistent HTTP response stream.'
      },
      visualizationType: 'realtime'
    }
  },
  {
    id: 'dns-connection-lifecycle',
    name: 'DNS, TCP & TLS Lifecycle',
    path: '/topics/dns-connection-lifecycle',
    lessonStructure: ['dns lookup', 'tcp 3-way handshake', 'tls 1.3 negotiation', 'connection pooling'],
    content: {
      definition: 'Before HTTP bytes can flow, client and server execute three sequential network phases: DNS IP resolution, TCP connection establishment, and TLS cryptographic key exchange.',
      analogy: 'Like making an overseas delivery: look up the recipient warehouse coordinates in a registry (DNS), establish an open shipping corridor (TCP 3-way handshake), verify customs credentials and seal containers with cryptographic locks (TLS), then exchange cargo (HTTP).',
      detailedSections: [
        {
          title: 'DNS Resolution Chain',
          content: 'Browser cache &rarr; OS resolver &rarr; Recursive DNS server (ISP/1.1.1.1) &rarr; Root (.) &rarr; TLD (.com) &rarr; Authoritative nameserver &rarr; IP Address returned with a Time-To-Live (TTL).'
        },
        {
          title: 'TCP 3-Way Handshake & Keep-Alive',
          subItems: [
            { label: 'SYN', description: 'Client sends SYN packet with Initial Sequence Number (ISN).' },
            { label: 'SYN-ACK', description: 'Server responds with SYN-ACK, acknowledging client ISN and sending its own.' },
            { label: 'ACK', description: 'Client acknowledges server ISN. The reliable bidirectional socket is established.' },
            { label: 'Keep-Alive Pooling', description: 'Persistent sockets reuse open connections across requests, eliminating repeated 3-way handshake overhead.' }
          ]
        },
        {
          title: 'TLS 1.3 1-RTT Handshake',
          content: 'Client transmits ClientHello with supported ciphers and an ephemeral KeyShare in the very first flight. The server returns its KeyShare, certificate chain, and Finished message in 1 roundtrip (1-RTT), initiating forward-secret symmetric encryption.'
        }
      ],
      visualizationType: 'lifecycle'
    }
  },
  {
    id: 'performance',
    name: 'Performance & Best Practices',
    path: '/topics/performance',
    lessonStructure: ['common mistakes', 'optimization strategies', 'before/after performance visualization'],
    content: {
      definition: 'Building high-performance web apps requires balancing freshness with speed. Here are the industry-standard strategies.',
      detailedSections: [
        {
          title: 'The "Golden Rule"',
          content: 'Cache static assets (CSS, JS, Images) for a long time (1 year) using versioned filenames (e.g., style.a1b2c3.css).'
        },
        {
          title: 'Common Mistakes',
          subItems: [
            { label: 'Cache-Busting', description: 'Not using unique names for files, causing users to see old versions.' },
            { label: 'Under-Caching', description: 'Forcing a download on every visit for files that rarely change.' },
            { label: 'Over-Caching', description: 'Caching sensitive or frequently changing data for too long.' }
          ]
        }
      ],
      visualizationType: 'performance'
    }
  }

  ,
  {
    id: 'http-semantics',
    name: 'HTTP Semantics, Range & Conditional Requests',
    path: '/topics/http-semantics',
    lessonStructure: ['safe vs idempotent', 'conditional requests', 'range requests', 'content negotiation'],
    content: {
      definition: 'RFC 9110 defines what HTTP methods and status codes mean. Safe methods never change server state; idempotent methods can be retried safely; conditional and range requests let clients fetch only what changed or only the bytes they need.',
      analogy: 'Safe methods are like reading a library book; idempotent methods are like telling the librarian "put this book on shelf 4" — repeating it leaves the same result. Range requests are asking for just one chapter, and conditional requests are asking "has this book changed since I read it?"',
      syntax: 'PATCH /users/42 HTTP/1.1\nIf-Match: "v7"\nRange: bytes=0-1023',
      detailedSections: [
        {
          title: 'Method semantics matrix',
          content: 'Safe (no state change): GET, HEAD, OPTIONS, TRACE. Idempotent (one or many calls have the same effect): GET, HEAD, OPTIONS, TRACE, PUT, DELETE. Neither safe nor idempotent: POST, and PATCH unless the patch is explicitly designed for safe retries.',
          subItems: [
            { label: 'PUT vs PATCH', description: 'PUT replaces the entire representation; PATCH applies a partial document such as JSON Merge Patch or JSON Patch.' },
            { label: 'POST vs PUT', description: 'POST asks the server to create/process a subordinate resource (often returning 201 + Location); PUT targets a known URL and replaces it.' },
            { label: 'OPTIONS & HEAD', description: 'OPTIONS discovers capabilities or answers CORS preflight; HEAD returns the status and headers without a body.' }
          ]
        },
        {
          title: 'Conditional requests (preconditions)',
          content: 'Clients send validators back to make requests conditional. If-None-Match with an ETag returns 304 Not Modified for GET/HEAD when the copy is still valid (412 Precondition Failed otherwise). If-Match prevents lost updates on PUT/PATCH/DELETE: only apply the change if the current ETag matches — otherwise return 412.',
          subItems: [
            { label: 'If-None-Match', description: 'Cache revalidation for GET/HEAD; 304 means reuse the stored body.' },
            { label: 'If-Match', description: 'Optimistic concurrency for writes; mismatched ETag returns 412 Precondition Failed.' },
            { label: 'If-Modified-Since / If-Unmodified-Since', description: 'Date-based validators; ETags are preferred because they are precise.' }
          ]
        },
        {
          title: 'Range requests & partial content',
          content: 'A client can send Range: bytes=0-1023 (or multiple ranges) and the server answers 206 Partial Content with Content-Range and Content-Length for the slice. If the range is unsatisfiable the server returns 416 Range Not Satisfiable. If-Range lets a client resume a download only if the validator still matches. Range requests power resumable downloads, PDF viewers, and video seeking.',
          code: 'GET /video.mp4 HTTP/1.1\nRange: bytes=1024-\nIf-Range: "v3"\n\nHTTP/1.1 206 Partial Content\nContent-Range: bytes 1024-2047/2048\nContent-Length: 1024'
        },
        {
          title: 'Negotiation, redirects & idempotency',
          content: 'Accept / Accept-Language / Accept-Encoding let clients negotiate representations; responses must include Vary so caches store separate variants. Redirect semantics matter: 301/308 are permanent (method-preserving for 308, 301 may change POST to GET), 302/307 are temporary (307 preserves method), and 303 forces GET — used in Post/Redirect/Get (PRG). 103 Early Hints can preload assets before the final response.'
        }
      ],
      example: {
        request: 'GET /reports/annual.pdf HTTP/1.1\nIf-None-Match: "v5"\nRange: bytes=0-65535',
        response: 'HTTP/1.1 206 Partial Content\nETag: "v6"\nContent-Range: bytes 0-65535/1048576\nContent-Type: application/pdf\n\n<first 64 KB>',
        explanation: 'The ETag changed from v5 to v6 so the full representation is newer; the server returns only the requested 64 KB slice with 206 instead of re-sending the whole megabyte.',
        highlights: ['206 Partial Content carries Content-Range', 'If-Match protects writes from lost updates', 'Vary tells caches when negotiation changes the response']
      },
      visualizationType: 'semantics'
    }
  },
  {
    id: 'cookie-security',
    name: 'Cookie Security & Session Attributes',
    path: '/topics/cookie-security',
    lessonStructure: ['Set-Cookie attributes', 'SameSite behavior', 'CSRF relationship', 'third-party cookies'],
    content: {
      definition: 'Cookies carry session state across stateless HTTP requests, but misconfigured attributes turn convenience into a vulnerability. HttpOnly blocks JavaScript reads, Secure requires HTTPS, and SameSite limits cross-site sends.',
      analogy: 'A cookie is a wristband at an event. HttpOnly means only staff can read it, Secure means it is only issued inside the venue (HTTPS), and SameSite decides whether staff at other venues may accept it.',
      syntax: 'Set-Cookie: session=abc123; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=3600',
      detailedSections: [
        {
          title: 'Cookie attributes that matter',
          subItems: [
            { label: 'HttpOnly', description: 'Blocks document.cookie access in JavaScript; mitigates session-token theft via XSS.' },
            { label: 'Secure', description: 'Cookie only sent over HTTPS (except localhost). Required for SameSite=None in modern browsers.' },
            { label: 'SameSite', description: 'Lax sends cookies on top-level safe navigation; Strict only same-site; None sends cross-site but requires Secure.' },
            { label: 'Path / Domain', description: 'Scopes where the cookie is sent. Keep cookies host-only unless subdomains truly need them.' },
            { label: 'Max-Age / Expires', description: 'Controls persistence. Session cookies disappear when the browser closes; avoid long-lived session cookies.' }
          ]
        },
        {
          title: 'Why cookies enable CSRF',
          content: 'Because the browser automatically attaches cookies to requests to their origin, a malicious site can trigger a state-changing request to your bank and the browser will include the session cookie. SameSite=Lax/Strict reduces cross-site sends, but state-changing endpoints should still require CSRF tokens or strict Origin checks.'
        },
        {
          title: 'Third-party cookie changes',
          content: 'Cookies set by a different eTLD+1 than the page are third-party cookies. Browsers increasingly block or partition them, so cross-site auth and analytics should plan for storage partitioning, CHIPS (Partitioned cookies), or token-based alternatives.'
        }
      ],
      example: {
        request: 'POST /login HTTP/1.1\nContent-Type: application/json\n\n{"user":"ada"}',
        response: 'HTTP/1.1 204 No Content\nSet-Cookie: session=abc123; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=3600\nSet-Cookie: theme=dark; Path=/; SameSite=Lax; Max-Age=31536000',
        explanation: 'The session cookie is HttpOnly + Secure + SameSite=Lax so script cannot read it and cross-site POSTs do not silently attach it; the theme preference cookie is non-sensitive and long-lived.',
        highlights: ['Use __Host- prefix for strong host-only secure cookies', 'Never store secrets in non-HttpOnly cookies', 'Clear cookies server-side on logout with Max-Age=0']
      },
      visualizationType: 'cookies'
    }
  },
  {
    id: 'advanced-caching',
    name: 'Advanced HTTP Caching (RFC 9111)',
    path: '/topics/advanced-caching',
    lessonStructure: ['shared cache directives', 'stale-while-revalidate', 'Vary and cache keys', 'invalidation'],
    content: {
      definition: 'RFC 9111 defines how caches compute freshness, reuse stale responses, and keep variants separate. Shared caches such as CDNs need s-maxage, Vary, and revalidation rules that private browser caches do not.',
      analogy: 'A browser cache is your personal pantry; a CDN is the neighborhood warehouse. max-age controls the pantry, s-maxage controls the warehouse, and stale-while-revalidate lets the warehouse hand out yesterday’s bread while restocking in the background.',
      syntax: 'Cache-Control: public, s-maxage=600, stale-while-revalidate=60, stale-if-error=86400',
      detailedSections: [
        {
          title: 'Directive reference',
          subItems: [
            { label: 'max-age / s-maxage', description: 'Freshness lifetime in seconds for private browsers / shared CDNs. s-maxage overrides max-age for shared caches.' },
            { label: 'stale-while-revalidate', description: 'After freshness expires, serve stale for this many seconds while revalidating asynchronously.' },
            { label: 'stale-if-error', description: 'If origin returns 5xx or is unreachable, serve stale for this many seconds instead of failing.' },
            { label: 'immutable', description: 'Promises the response will never change during its freshness lifetime; stop revalidation on reload.' },
            { label: 'no-cache vs no-store', description: 'no-cache stores but always revalidates before use; no-store forbids writing to cache at all (use for sensitive data).' }
          ]
        },
        {
          title: 'Freshness, Age and Vary',
          content: 'A cache computes age from Date, Age, and response-delay headers. If age < freshness lifetime the response is fresh. Vary lists request headers that change the representation (Accept-Encoding, Accept-Language, Origin); caches keep separate entries per variant so compressed and identity responses never collide.'
        },
        {
          title: 'Invalidation and cache keys',
          content: 'Successful unsafe methods (POST/PUT/PATCH/DELETE) invalidate cached responses for the target URI and Location/Content-Location if they are on the same origin. Purge CDN caches by tag/key after deploys when versioned filenames are not available.'
        }
      ],
      example: {
        response: 'HTTP/1.1 200 OK\nCache-Control: public, s-maxage=600, stale-while-revalidate=60\nAge: 590\nETag: "v42"\nVary: Accept-Encoding\nContent-Encoding: br',
        explanation: 'The CDN has 10 seconds of fresh lifetime left. For the next 60 seconds after that it can serve stale-while-revalidate while fetching a fresh copy asynchronously; compressed clients and uncompressed clients are cached separately because of Vary.',
        highlights: ['s-maxage wins over max-age on CDNs', 'Vary: Accept-Encoding prevents compressed/uncompressed collisions', 'Use immutable for hashed static assets']
      },
      visualizationType: 'cache-lab'
    }
  },
  {
    id: 'tls-certificates',
    name: 'TLS 1.3 & Certificate Validation',
    path: '/topics/tls-certificates',
    lessonStructure: ['TLS 1.3 handshake', 'certificate chain', 'ALPN and SNI', '0-RTT replay risk'],
    content: {
      definition: 'TLS 1.3 reduces the handshake to one round trip (1-RTT) with forward-secret key exchange, terminates the plaintext after ServerHello, and validates the server’s X.509 certificate chain against a trusted CA for the requested hostname.',
      analogy: 'The server shows a notarized passport (certificate chain) issued by a trusted authority. SNI is the name on the door you knocked on; ALPN is agreeing which language (HTTP/2 or HTTP/1.1) you will speak inside.',
      syntax: 'ClientHello: key_share, supported_versions=TLS1.3, server_name=example.com, alpn=h2,http/1.1',
      detailedSections: [
        {
          title: 'TLS 1.3 1-RTT and 0-RTT',
          content: 'ClientHello carries a key share (typically X25519). ServerHello selects the cipher suite and returns its key share plus EncryptedExtensions, Certificate, CertificateVerify, and Finished. After this flight both sides derive traffic keys and HTTP can flow. Session resumption can allow 0-RTT early data, but 0-RTT requests are replayable — only use them for idempotent requests like GET.',
          subItems: [
            { label: 'Forward secrecy', description: 'Ephemeral ECDHE key shares ensure past sessions cannot be decrypted if the server’s long-term key leaks.' },
            { label: 'Replay hazard', description: '0-RTT early data can be replayed by an attacker; servers must reject early data for non-idempotent requests.' },
            { label: 'Encrypted handshake', description: 'In TLS 1.3 almost all handshake messages after ServerHello are encrypted, hiding certificate details from passive observers.' }
          ]
        },
        {
          title: 'Certificate validation checklist',
          content: 'A browser checks: chain of trust up to a root CA, valid date window (NotBefore/NotAfter), Subject Alternative Name contains the exact hostname (CN is legacy), key usage constraints, signature algorithm strength, and revocation status (OCSP/CRL or browser-managed checks).',
          code: 'Certificate chain:\n  leaf:  CN=example.com  SAN=DNS:example.com, DNS:www.example.com\n  inter: CN=R3 (issuer: ISRG Root X1)\n  root:  already in browser trust store'
        },
        {
          title: 'SNI and ALPN',
          content: 'SNI sends the target hostname in the ClientHello so one IP can host many certificates. ALPN negotiates the application protocol (h2, http/1.1, or h3 inside QUIC). HTTP/3 runs QUIC over UDP and uses TLS 1.3 integrated into the QUIC handshake.'
        }
      ],
      example: {
        request: 'ClientHello\nserver_name: example.com\nalpn: h2, http/1.1\nkey_share: X25519 ephemeral public key',
        response: 'ServerHello\nselected_version: TLS 1.3\ncipher: TLS_AES_128_GCM_SHA256\n{EncryptedExtensions, Certificate, CertificateVerify, Finished}',
        explanation: 'The client verifies the certificate covers example.com and chains to a trusted root, then derives the same traffic keys from the key share. HTTP/2 starts immediately after Finished.',
        highlights: ['Use ECDSA or RSA-2048+ certificates', 'Include all hostnames in SAN', 'HSTS forces future visits to HTTPS']
      },
      visualizationType: 'tls'
    }
  },
  {
    id: 'security-headers',
    name: 'Security Headers & Browser Isolation',
    path: '/topics/security-headers',
    lessonStructure: ['CSP', 'HSTS and framing', 'isolation policies', 'integrity and permissions'],
    content: {
      definition: 'Security headers tell the browser which capabilities a page is allowed to use. CSP restricts script and resource origins, HSTS forces HTTPS, framing policies block clickjacking, and COOP/COEP/CORP isolate browsing contexts.',
      analogy: 'Think of security headers as the venue’s rules posted at the door: which contractors may enter (CSP), whether you must use the secure entrance (HSTS), who may frame your stage (frame-ancestors), and whether other venues may share your room (COOP/COEP).',
      syntax: "Content-Security-Policy: default-src 'self'; script-src 'nonce-r4nd0m' 'strict-dynamic'; object-src 'none'; base-uri 'none'\nStrict-Transport-Security: max-age=63072000; includeSubDomains; preload",
      detailedSections: [
        {
          title: 'Content-Security-Policy without unsafe-inline',
          content: 'CSP restricts where scripts, styles, images, frames, and connections can load from. Nonce- or hash-based script-src with strict-dynamic allows your own scripts while blocking injected inline scripts. Avoid unsafe-inline; use nonces, hashes, and strict-dynamic for modern apps. Report violations with report-to/report-uri during rollout.',
          subItems: [
            { label: 'default-src', description: 'Fallback for fetch directives; start restrictive such as self or none.' },
            { label: 'script-src / style-src', description: 'Use nonce/hash + strict-dynamic; avoid unsafe-inline and wildcards.' },
            { label: 'frame-ancestors', description: 'Controls who may embed your page; supersedes X-Frame-Options: DENY/SAMEORIGIN.' }
          ]
        },
        {
          title: 'Transport, isolation & privacy headers',
          subItems: [
            { label: 'Strict-Transport-Security', description: 'Forces HTTPS for max-age seconds, includeSubDomains, optional preload list.' },
            { label: 'COOP / COEP / CORP', description: 'Cross-Origin-Opener-Policy and Embedder-Policy isolate browsing contexts and enable crossOriginIsolated features like SharedArrayBuffer; CORP gates no-cors resource loads.' },
            { label: 'Referrer-Policy / Permissions-Policy', description: 'Limit referrer leakage and disable unneeded APIs (camera, microphone, geolocation).' },
            { label: 'X-Content-Type-Options / SRI', description: 'nosniff stops MIME sniffing; Subresource Integrity verifies third-party script hashes.' }
          ]
        }
      ],
      example: {
        response: 'HTTP/1.1 200 OK\nContent-Security-Policy: default-src \'self\'; script-src \'nonce-abc123\' \'strict-dynamic\'; object-src \'none\'; base-uri \'none\'; frame-ancestors \'none\'\nStrict-Transport-Security: max-age=63072000; includeSubDomains; preload\nX-Content-Type-Options: nosniff\nReferrer-Policy: strict-origin-when-cross-origin',
        explanation: 'Inline injected scripts lack the nonce and are blocked, framing is denied, HTTPS is forced for two years including subdomains, and MIME sniffing is disabled.',
        highlights: ['Use CSP nonces/hashes instead of unsafe-inline', 'Prefer frame-ancestors over X-Frame-Options', 'Test CSP in report-only mode before enforcing']
      },
      visualizationType: 'security'
    }
  }
];

export const topics: Topic[] = baseTopics.map((topic) => {
  const supplement = CONTENT_SUPPLEMENTS[topic.id];
  if (!supplement) return topic;
  return {
    ...topic,
    content: {
      ...topic.content,
      ...supplement,
      detailedSections: supplement.detailedSections
        ? [...(topic.content.detailedSections ?? []), ...supplement.detailedSections]
        : topic.content.detailedSections,
    },
  };
});
