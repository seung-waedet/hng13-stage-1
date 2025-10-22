const request = require('supertest');
const app = require('../index');

describe('Strings API', () => {
  it('should create a new string analysis', async () => {
    const res = await request(app)
      .post('/strings')
      .send({ value: 'hello world' });
    expect(res.statusCode).toEqual(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.value).toEqual('hello world');
    expect(res.body.properties.length).toEqual(11);
    expect(res.body.properties.word_count).toEqual(2);
  });

  it('should return 409 if string already exists', async () => {
    await request(app)
      .post('/strings')
      .send({ value: 'hello world' });
    const res = await request(app)
      .post('/strings')
      .send({ value: 'hello world' });
    expect(res.statusCode).toEqual(409);
  });

  it('should get a specific string', async () => {
    await request(app)
      .post('/strings')
      .send({ value: 'madam' });
    const res = await request(app).get('/strings/madam');
    expect(res.statusCode).toEqual(200);
    expect(res.body.value).toEqual('madam');
    expect(res.body.properties.is_palindrome).toEqual(true);
  });

  it('should return 404 if string not found', async () => {
    const res = await request(app).get('/strings/nonexistent');
    expect(res.statusCode).toEqual(404);
  });

  it('should filter strings', async () => {
    await request(app)
      .post('/strings')
      .send({ value: 'level' });
    await request(app)
      .post('/strings')
      .send({ value: 'test' });

    const res = await request(app).get('/strings?is_palindrome=true');
    expect(res.statusCode).toEqual(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    res.body.data.forEach(item => {
      expect(item.properties.is_palindrome).toEqual(true);
    });
  });

  it('should filter by natural language', async () => {
    await request(app)
      .post('/strings')
      .send({ value: 'racecar' });

    const res = await request(app).get('/strings/filter-by-natural-language?query=all single word palindromic strings');
    expect(res.statusCode).toEqual(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    res.body.data.forEach(item => {
      expect(item.properties.is_palindrome).toEqual(true);
      expect(item.properties.word_count).toEqual(1);
    });
  });

  it('should delete a string', async () => {
    await request(app)
      .post('/strings')
      .send({ value: 'tobedeleted' });
    const res = await request(app).delete('/strings/tobedeleted');
    expect(res.statusCode).toEqual(204);
  });

  it('should return 404 when trying to delete a non-existent string', async () => {
    const res = await request(app).delete('/strings/nonexistent');
    expect(res.statusCode).toEqual(404);
  });
});
