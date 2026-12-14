import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  it('trả cặp token mới về cho client khi refresh', async () => {
    const tokens = { access_token: 'access', refresh_token: 'refresh' };
    const refresh = jest.fn().mockResolvedValue(tokens);
    const controller = new AuthController({
      refresh,
    } as unknown as AuthService);

    await expect(
      controller.refresh({ refreshToken: 'old-token' }),
    ).resolves.toEqual(tokens);
    expect(refresh).toHaveBeenCalledWith('old-token');
  });
});
