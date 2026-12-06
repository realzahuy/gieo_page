const { createServer } = require('node:http');

function createS3Fixture() {
  const objects = new Map();
  return createServer(async (request, response) => {
    const key = new URL(request.url, 'http://localhost').pathname;
    if (key === '/health') return response.writeHead(200).end();
    if (request.method === 'PUT') {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      objects.set(key, { body: Buffer.concat(chunks), mimeType: request.headers['content-type'] });
      return response.writeHead(200).end();
    }
    if (request.method === 'DELETE') {
      objects.delete(key);
      return response.writeHead(204).end();
    }
    const object = objects.get(key);
    if (!object) {
      return response
        .writeHead(404, { 'Content-Type': 'application/xml' })
        .end('<Error><Code>NoSuchKey</Code></Error>');
    }
    const range = /^bytes=(\d+)-(\d+)$/.exec(request.headers.range ?? '');
    const headers = { 'Content-Type': object.mimeType };
    if (range) {
      const [, start, end] = range;
      headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + object.body.length;
      const body = object.body.subarray(Number(start), Number(end) + 1);
      return response.writeHead(206, { ...headers, 'Content-Length': body.length }).end(body);
    }
    return response
      .writeHead(200, { ...headers, 'Content-Length': object.body.length })
      .end(object.body);
  });
}

if (require.main === module) createS3Fixture().listen(4002, '127.0.0.1');
module.exports = { createS3Fixture };
