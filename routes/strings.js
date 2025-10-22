/**
 * @swagger
 * tags:
 *   name: Strings
 *   description: API for string analysis
 */
const express = require("express");
const router = express.Router();
const crypto = require("crypto");

const stringsData = new Map();

const analyzeString = (value) => {
  const length = value.length;
  const is_palindrome =
    value.toLowerCase() === value.toLowerCase().split("").reverse().join("");
  const unique_characters = new Set(value).size;
  const word_count = value.trim().split(/\s+/).length;
  const sha256_hash = crypto.createHash("sha256").update(value).digest("hex");
  const character_frequency_map = {};
  for (const char of value) {
    character_frequency_map[char] = (character_frequency_map[char] || 0) + 1;
  }

  return {
    length,
    is_palindrome,
    unique_characters,
    word_count,
    sha256_hash,
    character_frequency_map,
  };
};

/**
 * @swagger
 * /strings:
 *   post:
 *     summary: Analyze a string and save its properties.
 *     tags: [Strings]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               value:
 *                 type: string
 *                 example: "hello world"
 *     responses:
 *       201:
 *         description: String analyzed and saved successfully.
 *       400:
 *         description: Missing "value" field.
 *       422:
 *         description: Invalid data type for "value" (must be string).
 *       409:
 *         description: String already exists in the system.
 */
router.post("/", (req, res) => {
  const { value } = req.body;

  if (!value) {
    return res.status(400).json({ error: 'Missing "value" field' });
  }

  if (typeof value !== "string") {
    return res
      .status(422)
      .json({ error: 'Invalid data type for "value" (must be string)' });
  }

  const sha256_hash = crypto.createHash("sha256").update(value).digest("hex");

  if (stringsData.has(sha256_hash)) {
    return res
      .status(409)
      .json({ error: "String already exists in the system" });
  }

  const properties = analyzeString(value);
  const newString = {
    id: sha256_hash,
    value,
    properties,
    created_at: new Date().toISOString(),
  };

  stringsData.set(sha256_hash, newString);

  res.status(201).json(newString);
});

/**
 * @swagger
 * /strings/{string_value}:
 *   get:
 *     summary: Retrieve the properties of a specific string.
 *     tags: [Strings]
 *     parameters:
 *       - in: path
 *         name: string_value
 *         required: true
 *         schema:
 *           type: string
 *         description: The string to retrieve.
 *     responses:
 *       200:
 *         description: String properties retrieved successfully.
 *       404:
 *         description: String does not exist in the system.
 */
router.get("/:string_value", (req, res) => {
  const { string_value } = req.params;
  const sha256_hash = crypto
    .createHash("sha256")
    .update(string_value)
    .digest("hex");

  if (stringsData.has(sha256_hash)) {
    const stringData = stringsData.get(sha256_hash);
    return res.status(200).json(stringData);
  } else {
    // Search by value if not found by hash
    for (const [key, value] of stringsData.entries()) {
      if (value.value === string_value) {
        return res.status(200).json(value);
      }
    }
  }

  res.status(404).json({ error: "String does not exist in the system" });
});

/**
 * @swagger
 * /strings:
 *   get:
 *     summary: Filter and retrieve strings based on their properties.
 *     tags: [Strings]
 *     parameters:
 *       - in: query
 *         name: is_palindrome
 *         schema:
 *           type: boolean
 *         description: Filter by whether the string is a palindrome.
 *       - in: query
 *         name: min_length
 *         schema:
 *           type: integer
 *         description: Filter by minimum length.
 *       - in: query
 *         name: max_length
 *         schema:
 *           type: integer
 *         description: Filter by maximum length.
 *       - in: query
 *         name: word_count
 *         schema:
 *           type: integer
 *         description: Filter by word count.
 *       - in: query
 *         name: contains_character
 *         schema:
 *           type: string
 *         description: Filter by strings containing a specific character.
 *     responses:
 *       200:
 *         description: A list of strings that match the filter criteria.
 *       400:
 *         description: Invalid query parameter values or types.
 */
router.get("/", (req, res) => {
  const {
    is_palindrome,
    min_length,
    max_length,
    word_count,
    contains_character,
  } = req.query;

  let filteredData = Array.from(stringsData.values());

  const filters_applied = {};

  if (is_palindrome !== undefined) {
    const isPalindromeBool = is_palindrome.toLowerCase() === "true";
    filteredData = filteredData.filter(
      (item) => item.properties.is_palindrome === isPalindromeBool,
    );
    filters_applied.is_palindrome = isPalindromeBool;
  }

  if (min_length !== undefined) {
    const minLengthInt = parseInt(min_length, 10);
    if (isNaN(minLengthInt)) {
      return res
        .status(400)
        .json({ error: "Invalid query parameter values or types" });
    }
    filteredData = filteredData.filter(
      (item) => item.properties.length >= minLengthInt,
    );
    filters_applied.min_length = minLengthInt;
  }

  if (max_length !== undefined) {
    const maxLengthInt = parseInt(max_length, 10);
    if (isNaN(maxLengthInt)) {
      return res
        .status(400)
        .json({ error: "Invalid query parameter values or types" });
    }
    filteredData = filteredData.filter(
      (item) => item.properties.length <= maxLengthInt,
    );
    filters_applied.max_length = maxLengthInt;
  }

  if (word_count !== undefined) {
    const wordCountInt = parseInt(word_count, 10);
    if (isNaN(wordCountInt)) {
      return res
        .status(400)
        .json({ error: "Invalid query parameter values or types" });
    }
    filteredData = filteredData.filter(
      (item) => item.properties.word_count === wordCountInt,
    );
    filters_applied.word_count = wordCountInt;
  }

  if (contains_character !== undefined) {
    if (contains_character.length !== 1) {
      return res
        .status(400)
        .json({ error: "Invalid query parameter values or types" });
    }
    filteredData = filteredData.filter((item) =>
      item.value.includes(contains_character),
    );
    filters_applied.contains_character = contains_character;
  }

  res
    .status(200)
    .json({ data: filteredData, count: filteredData.length, filters_applied });
});

/**
 * @swagger
 * /strings/filter-by-natural-language:
 *   get:
 *     summary: Filter strings using a natural language query.
 *     tags: [Strings]
 *     parameters:
 *       - in: query
 *         name: query
 *         required: true
 *         schema:
 *           type: string
 *         description: The natural language query to filter by.
 *     responses:
 *       200:
 *         description: A list of strings that match the natural language query.
 *       400:
 *         description: Missing or unparsable query parameter.
 */
router.get("/filter-by-natural-language", (req, res) => {
  const { query } = req.query;

  if (!query) {
    return res.status(400).json({ error: "Missing query parameter" });
  }

  const parsed_filters = {};
  const words = query.toLowerCase().split(" ");

  if (query.includes("single word")) {
    parsed_filters.word_count = 1;
  }

  if (query.includes("palindromic")) {
    parsed_filters.is_palindrome = true;
  }

  const longerThanIndex = words.indexOf("longer");
  if (
    longerThanIndex !== -1 &&
    words.length > longerThanIndex + 2 &&
    words[longerThanIndex + 1] === "than"
  ) {
    const length = parseInt(words[longerThanIndex + 2], 10);
    if (!isNaN(length)) {
      parsed_filters.min_length = length + 1;
    }
  }

  const containsIndex = words.indexOf("containing");
  if (
    containsIndex !== -1 &&
    words.length > containsIndex + 2 &&
    words[containsIndex + 1] === "the" &&
    words[containsIndex + 2] === "letter"
  ) {
    if (words.length > containsIndex + 3) {
      const letter = words[containsIndex + 3];
      if (letter.length === 1) {
        parsed_filters.contains_character = letter;
      }
    }
  }

  if (query.includes("first vowel")) {
    parsed_filters.contains_character = "a";
  }

  if (Object.keys(parsed_filters).length === 0) {
    return res
      .status(400)
      .json({ error: "Unable to parse natural language query" });
  }

  let filteredData = Array.from(stringsData.values());

  if (parsed_filters.word_count !== undefined) {
    filteredData = filteredData.filter(
      (item) => item.properties.word_count === parsed_filters.word_count,
    );
  }

  if (parsed_filters.is_palindrome !== undefined) {
    filteredData = filteredData.filter(
      (item) => item.properties.is_palindrome === parsed_filters.is_palindrome,
    );
  }

  if (parsed_filters.min_length !== undefined) {
    filteredData = filteredData.filter(
      (item) => item.properties.length >= parsed_filters.min_length,
    );
  }

  if (parsed_filters.contains_character !== undefined) {
    filteredData = filteredData.filter((item) =>
      item.value.includes(parsed_filters.contains_character),
    );
  }

  res.status(200).json({
    data: filteredData,
    count: filteredData.length,
    interpreted_query: {
      original: query,
      parsed_filters,
    },
  });
});

/**
 * @swagger
 * /strings/{string_value}:
 *   delete:
 *     summary: Delete a specific string.
 *     tags: [Strings]
 *     parameters:
 *       - in: path
 *         name: string_value
 *         required: true
 *         schema:
 *           type: string
 *         description: The string to delete.
 *     responses:
 *       204:
 *         description: String deleted successfully.
 *       404:
 *         description: String does not exist in the system.
 */
router.delete("/:string_value", (req, res) => {
  const { string_value } = req.params;
  const sha256_hash = crypto
    .createHash("sha256")
    .update(string_value)
    .digest("hex");

  if (stringsData.has(sha256_hash)) {
    stringsData.delete(sha256_hash);
    return res.status(204).send();
  }

  res.status(404).json({ error: "String does not exist in the system" });
});

module.exports = router;
