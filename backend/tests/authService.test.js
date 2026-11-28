const AuthService = require("../services/authService");

// groups related tests
describe("AuthService.register input validation", () => {
    // declare the auth service
    let authService;

    // create a fresh instance of the auth service before each test (keeps tests isolated)
    beforeEach(() => {
        const mockDatabase = {
            query: jest.fn(),
        };
        authService = new AuthService(mockDatabase);
    });

    // -- test scenarios -- //
    test("rejects missing or blank name with 400 ServiceError", async () => {
        /* await expect(promise).rejects.toMatchObject()
            - waits for async call to return
            - test fails if the promise resolves instead of throwing an error
            - checks that the thrown error includes name and status code properties with correct values
        */
        await expect(
            authService.register({
                name: "   ", // whitespace should trim to empty and fail
                email: "test@example.com",
                username: "test1",
                password: "test_password"
            })
        ).rejects.toMatchObject({
            name: "ServiceError",
            statusCode: 400
        });
    });

    test("rejects invalid email with 400 ServiceError", async () => {
        await expect(
            authService.register({
                name: "Test User",
                email: "invalid-email-test", // not in email format [string@string.string]
                username: "test1",
                password: "test_password"
            })
        ).rejects.toMatchObject({
            name: "ServiceError",
            statusCode: 400
        });
    });

    test("rejects invalid username with 400 ServiceError", async () => {
        await expect(
            authService.register({
                name: "Test User",
                email: "test@example.com",
                username: "cat", // username too short (4 chars minimum)
                password: "test_password"
            })
        ).rejects.toMatchObject({
            name: "ServiceError",
            statusCode: 400
        });
    });

    test("rejects short password with 400 ServiceError", async () => {
        await expect(
            authService.register({
                name: "Test User",
                email: "test@example.com",
                username: "test1",
                password: "badtest" // password too short (8 chars minimum)
            })
        ).rejects.toMatchObject({
            name: "ServiceError",
            statusCode: 400
        });
    });
});