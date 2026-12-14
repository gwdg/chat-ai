Fail closed when an encrypted response is not JSON

`createE2eeFetch` used to return the raw response when a decrypted exchange
answered with an unexpected content type, which handed ciphertext to callers
expecting plain data. It now throws instead, so a broken or downgraded
encrypted response is an error rather than silent garbage.
