import request from 'supertest';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TypeormConfig } from '../../typeorm.config';
import { INestApplication } from '@nestjs/common';
import { UserInputModel } from '../../src/Modules/Auth/Users/users.dto';
import { AuthModule } from '../../src/Modules/Auth/auth.module';
import { AppModule } from '../../src/app.module';

describe('Auth e2e', () => {
  let app: INestApplication;

  const testUser: UserInputModel = {
    phoneNumber: '+1234567890',
  };

  let code: string;
  let accessToken: string;
  let refreshCookie: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [TypeOrmModule.forRoot(TypeormConfig), AppModule, AuthModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  // ---------------- SIGN UP ----------------
  it('/POST auth/signup', async () => {
    return request(app.getHttpServer())
      .post('/auth/signup')
      .send(testUser)
      .expect(201)
      .then((res) => {
        expect(res.body.code).toBeDefined();
        code = res.body.code;
      });
  });

  // ---------------- SEND CODE ----------------
  it('/POST auth/sendCode (existing user)', async () => {
    return request(app.getHttpServer())
      .post('/auth/sendCode')
      .send({ phoneNumber: testUser.phoneNumber })
      .expect(200)
      .then((res) => {
        expect(res.body.code).toBeDefined();
        code = res.body.code;
      });
  });

  it('/POST auth/sendCode (user not found)', async () => {
    return request(app.getHttpServer())
      .post('/auth/sendCode')
      .send({ phoneNumber: '+0000000000' })
      .expect(404);
  });

  // ---------------- LOGIN WITH CODE ----------------
  it('/POST auth/code/:number (success)', async () => {
    return request(app.getHttpServer())
      .post(`/auth/code/${testUser.phoneNumber}`)
      .send({ code })
      .expect(200)
      .then((res) => {
        expect(res.body.accessToken).toBeDefined();

        accessToken = res.body.accessToken;

        const cookies = res.headers['set-cookie'];
        expect(cookies).toBeDefined();

        const cookieArray = Array.isArray(cookies) ? cookies : [cookies];
        const refresh = cookieArray.find((c: string) =>
          c.startsWith('refreshToken='),
        );
        expect(refresh).toBeDefined();

        refreshCookie = refresh;
      });
  });

  it('/POST auth/code/:number (wrong code)', async () => {
    return request(app.getHttpServer())
      .post(`/auth/code/${testUser.phoneNumber}`)
      .send({ code: 'wrong-code' })
      .expect(401);
  });

  // ---------------- REFRESH TOKEN ----------------
  it('/POST auth/refresh (success)', async () => {
    return request(app.getHttpServer())
      .post('/auth/refresh')
      .set('Cookie', refreshCookie)
      .expect(200)
      .then((res) => {
        expect(res.body.accessToken).toBeDefined();

        const cookies = res.headers['set-cookie'];
        expect(cookies).toBeDefined();
      });
  });

  it('/POST auth/refresh (no cookie)', async () => {
    return request(app.getHttpServer()).post('/auth/refresh').expect(401);
  });

  // ---------------- ADMIN LOGIN ----------------
  it('/POST auth/admin (success)', async () => {
    return request(app.getHttpServer())
      .post('/auth/admin')
      .send({
        login: 'admin',
        password: 'admin',
      })
      .expect(200)
      .then((res) => {
        expect(res.body.accessToken).toBeDefined();
      });
  });

  it('/POST auth/admin (wrong creds)', async () => {
    return request(app.getHttpServer())
      .post('/auth/admin')
      .send({
        login: 'wrong',
        password: 'wrong',
      })
      .expect(404);
  });
});
