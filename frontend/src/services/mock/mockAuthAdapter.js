/**
 * In-memory mock authentication adapter for UI development and testing ONLY.
 *
 * IMPORTANT:
 * - Mock authentication does NOT provide real security.
 * - Passwords and session tokens are never stored in localStorage or sessionStorage.
 * - Replace with Spring Boot API integration by setting VITE_USE_MOCK_AUTH=false.
 */

const delay = (ms = 500) => new Promise((resolve) => setTimeout(resolve, ms));

// Pre-seeded demo user for quick local login testing.
const mockUsers = [
  {
    id: 'demo-user-1',
    fullName: 'Ananya Sharma',
    email: 'demo@sheild.ai',
    phoneNumber: '+91 98765 43210',
    password: 'Password@123',
  },
];

let currentMockUser = null;

function sanitizeUser(user) {
  if (!user) return null;
  const { password: _password, ...safeUser } = user;
  return safeUser;
}

export const mockAuthAdapter = {
  async login({ email, password }) {
    await delay(550);

    const normalizedEmail = email.trim().toLowerCase();
    const matchedUser = mockUsers.find(
      (user) => user.email.toLowerCase() === normalizedEmail
    );

    if (!matchedUser || matchedUser.password !== password) {
      throw new Error('Invalid email or password. Try demo@sheild.ai / Password@123.');
    }

    currentMockUser = sanitizeUser(matchedUser);
    return {
      user: currentMockUser,
      message: 'Signed in successfully (mock mode).',
    };
  },

  async register({ fullName, email, phoneNumber, password }) {
    await delay(650);

    const normalizedEmail = email.trim().toLowerCase();
    const existingIndex = mockUsers.findIndex(
      (user) => user.email.toLowerCase() === normalizedEmail
    );

    if (existingIndex !== -1) {
      if (currentMockUser && currentMockUser.email === normalizedEmail) {
        const updatedUser = {
          ...mockUsers[existingIndex],
          fullName: fullName.trim(),
          phoneNumber: phoneNumber.trim(),
          password,
        };
        mockUsers[existingIndex] = updatedUser;
        currentMockUser = sanitizeUser(updatedUser);
        return {
          user: currentMockUser,
          message: 'Account details updated (mock mode).',
        };
      }
      throw new Error('An account with this email address already exists.');
    }

    const newUser = {
      id: `mock-user-${Date.now()}`,
      fullName: fullName.trim(),
      email: normalizedEmail,
      phoneNumber: phoneNumber.trim(),
      password,
    };

    mockUsers.push(newUser);
    currentMockUser = sanitizeUser(newUser);

    return {
      user: currentMockUser,
      message: 'Account created successfully (mock mode).',
    };
  },

  async logout() {
    await delay(200);
    currentMockUser = null;
    return { message: 'Signed out.' };
  },

  async getCurrentUser() {
    await delay(150);
    return currentMockUser;
  },
};

