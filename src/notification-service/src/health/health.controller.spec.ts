import { HealthController } from './health.controller';

describe('HealthController', () => {
  let controller: HealthController;

  beforeEach(() => {
    controller = new HealthController();
  });

  it('returns ok status with service name', () => {
    expect(controller.health()).toEqual({
      status: 'ok',
      service: 'notification-service',
    });
  });
});
