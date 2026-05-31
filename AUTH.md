# Access & Refresh Tokens: Storage, Risks & Attacks

## Access Token vs Refresh Token

### Access Token
- Short-lived (5–30 min)
- Used to access APIs

```js
fetch("/api/profile", {
  headers: {
    Authorization: `Bearer ${accessToken}`
  }
});
```

### Refresh Token
- Long-lived (days/weeks)
- Used to get a new access token

```http
POST /auth/refresh
```

---

# Important Terms

## XSS (Cross-Site Scripting)

Attacker injects JavaScript into your website.

Example:

```js
alert(document.cookie);
```

If tokens are readable by JavaScript, an attacker may steal them.

### Impact
- Steal tokens
- Impersonate users
- Access accounts

---

## CSRF (Cross-Site Request Forgery)

Attacker tricks a logged-in user into sending requests.

Example:

```html
<form action="https://bank.com/transfer" method="POST">
  ...
</form>
```

Browser automatically sends cookies.

### Impact
- Unauthorized actions
- Money transfer
- Account changes

---

## Persists

Means data survives:

- Page refresh
- Browser restart

Example:

```js
localStorage.setItem("token", token);
```

Token still exists after refresh.

---

## JS (JavaScript) Can Read?

Means:

```js
localStorage.getItem("token");
document.cookie;
```

can access the token.

If attacker executes JavaScript through XSS, they may steal it.

---

# Storage Comparison

| Storage | XSS Risk | CSRF Risk | Persists | JS Can Read? |
|----------|----------|----------|----------|----------|
| localStorage | High | Low | Yes | Yes |
| Cookie | High | High | Yes | Yes |
| HttpOnly Cookie | Low | High* | Yes | No |
| Memory | Low | Low | No | Yes |

\* Use SameSite and CSRF protection.

---

# 1. localStorage

## Example

```js
localStorage.setItem("accessToken", token);
```

### Vulnerable To

### XSS

Attacker executes:

```js
const token = localStorage.getItem("accessToken");
sendToAttacker(token);
```

### Pros
- Easy
- Persists refresh
- Popular

### Cons
- Token theft through XSS
- Not ideal for refresh tokens

---

# 2. Regular Cookies

## Example

```http
Set-Cookie: token=abc123
```

### Vulnerable To

### XSS

```js
document.cookie
```

Cookie can be stolen.

### CSRF

Browser automatically sends cookies:

```http
POST /transfer
Cookie: token=abc123
```

### Pros
- Browser-managed
- Persists refresh

### Cons
- XSS theft possible
- CSRF risk

---

# 3. HttpOnly Cookies

## Example

```http
Set-Cookie: refreshToken=xyz;
HttpOnly;
Secure;
SameSite=Strict
```

### Vulnerable To

### XSS

Attacker cannot read:

```js
document.cookie
```

Refresh token stays hidden.

### CSRF

Browser may still send cookie automatically.

### Pros
- Best XSS protection
- JavaScript cannot steal token
- Ideal for refresh tokens

### Cons
- Requires CSRF protection
- More backend setup

---

# 4. Memory

## Example

```js
let accessToken = token;
```

### Vulnerable To

### Active XSS

Attacker may access variables currently in memory.

Example:

```js
console.log(accessToken);
```

### Pros
- Removed on refresh
- No persistent token theft
- Good for access tokens

### Cons
- User loses token on reload
- Not persistent

---

# Recommended Modern Setup

## Access Token

Store in:

```text
Memory
```

Reason:
- Short-lived
- Less exposure

---

## Refresh Token

Store in:

```text
HttpOnly + Secure + SameSite Cookie
```

Reason:
- JavaScript cannot steal it
- Safer against XSS

---

---

# Refresh Token Rotation

## What Is It?

When a refresh token is used, the server:

```text
1. Validates the current Refresh Token
2. Revokes it
3. Issues a new Access Token
4. Issues a new Refresh Token
```

Example:

```text
RT1 → Used
 ↓
RT1 → Revoked
RT2 → Issued
```

---

## Why Use It?

If a refresh token is stolen:

### Without Rotation

```text
Attacker can keep using the stolen Refresh Token
until it expires.
```

### With Rotation

```text
Once the legitimate user uses the token,
the old Refresh Token becomes invalid.
```

The attacker can no longer use it.

---

## Pros

- Better protection against stolen refresh tokens
- Limits session hijacking
- Industry-recommended security practice

---

## Cons

- Slightly more backend complexity
- Requires updating the stored refresh token on every refresh request

---

## Recommendation

```text
Access Token  -> Memory
Refresh Token -> HttpOnly Cookie
Token Rotation -> Enabled
```

This is the modern production-standard authentication setup.

---

---

# Typical Attack Comparison

| Storage | Attacker Can Read Token? |
|----------|----------|
| localStorage | Yes |
| Cookie | Yes |
| HttpOnly Cookie | No |
| Memory | Sometimes (if XSS is active) |

---

# Industry Recommendation

```text
Access Token  -> Memory
Refresh Token -> HttpOnly Cookie
```

This is the most common setup in modern production applications.
