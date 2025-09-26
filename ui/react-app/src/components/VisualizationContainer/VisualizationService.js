/**
 * Visualization Service
 * Contains logic for data analysis and determining visualization types
 */

// Chart colors
export const CHART_COLORS = [
  '#1192e8', '#005d5d', '#fa4d56', '#570408', 
  '#198038', '#002d9c', '#ee538b', '#b28600', 
  '#009d9a', '#8a3800', '#a56eff', '#009d9a'
];

/**
 * Check if a value is likely a date
 * @param {any} value - The value to check
 * @returns {boolean} True if the value is likely a date
 */
const isLikelyDate = (value) => {
  if (value === null || value === undefined) return false;
  
  // Check common date formats
  if (typeof value === 'string') {
    // ISO date format (YYYY-MM-DD)
    if (/^\d{4}-\d{2}-\d{2}/.test(value)) return true;
    
    // MM/DD/YYYY or DD/MM/YYYY format
    if (/^\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}$/.test(value)) return true;
    
    // Month names (Jan, February, etc.)
    if (/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test(value)) return true;
  }
  
  // If it's a Date object
  if (value instanceof Date) return true;
  
  // If it's a timestamp number (large 10+ digit number)
  if (typeof value === 'number' && value > 1000000000) {
    // Check if it looks like a valid timestamp (1970-2100)
    const date = new Date(value);
    const year = date.getFullYear();
    return year >= 1970 && year <= 2100;
  }
  
  return false;
};

/**
 * Check if a value is likely numeric or can be converted to a number
 * @param {any} value - The value to check
 * @returns {boolean} True if the value is numeric
 */
const isNumeric = (value) => {
  if (value === null || value === undefined || value === '') return false;
  
  // Direct number
  if (typeof value === 'number') return !isNaN(value);
  
  // String representation of number
  if (typeof value === 'string') {
    // Percentage value (e.g., "75%")
    if (value.endsWith('%')) {
      const numPart = parseFloat(value.replace('%', ''));
      return !isNaN(numPart);
    }
    
    // Currency value (e.g., "$100.50")
    if (/^[$£€¥][\d,.]+$/.test(value)) {
      const numPart = parseFloat(value.replace(/[$£€¥,]/g, ''));
      return !isNaN(numPart);
    }
    
    // Try to parse as a number
    return !isNaN(parseFloat(value)) && isFinite(value);
  }
  
  return false;
};

/**
 * Determine if data is suitable for a stacked bar chart
 * @param {Array} data - The data array
 * @param {Object} columnTypes - Object mapping column names to their detected types
 * @returns {boolean} True if stacked bar chart is suitable
 */
const isSuitableForStackedBar = (data, columnTypes) => {
  // Need at least 3 columns for a stacked bar chart to be useful
  if (!data || data.length === 0 || Object.keys(data[0]).length < 3) {
    return false;
  }
  
  // We need at least one category column and multiple numeric columns
  const categoryColumns = Object.keys(columnTypes).filter(col => 
    columnTypes[col] === 'category' || columnTypes[col] === 'date');
  const numericColumns = Object.keys(columnTypes).filter(col => 
    columnTypes[col] === 'numeric');
  
  // Check if we have the minimal requirements
  if (categoryColumns.length < 1 || numericColumns.length < 2) {
    return false;
  }
  
  // Additional check: see if there are multiple values for categories
  // that would benefit from stacking
  const primaryCategory = categoryColumns[0];
  const uniqueCategories = new Set();
  data.slice(0, Math.min(100, data.length)).forEach(row => {
    if (row[primaryCategory]) {
      uniqueCategories.add(String(row[primaryCategory]));
    }
  });
  
  // If we have a good number of categories, stacked bars become useful
  return uniqueCategories.size >= 2 && uniqueCategories.size <= 10;
};

/**
 * Calculate a suitability score for a column to be plotted,
 * prioritizing meaningful variation over simple high cardinality (like IDs).
 *
 * The score attempts to represent the degree of "interesting" variation/distribution
 * while assigning a low score to columns identified as likely unique identifiers.
 *
 * @param {string} columnName - Name of the column to analyze
 * @param {Array<Object>} data - Dataset to analyze (array of objects)
 * @returns {number} Suitability score (higher means potentially more interesting
 * for plotting variation/distribution, a very small positive number indicates
 * non-zero variation in a non-ID column, 0 indicates likely ID or no variation).
 */
function calculateVariationScore(columnName, data) {
    // Minimum score threshold for columns with variation, to distinguish from 0-scored IDs
    // Columns with actual variation (not IDs, >1 unique value) will score at least this value.
    const MIN_VARIATION_SCORE = 0.01; // A small value > 0

    // 1. Extract Values, filtering out nulls, undefined, and empty strings.
    // Empty strings are often like missing data or a category, filtering them out
    // initially simplifies variation calculation if we only care about non-empty values.
    const values = data.map(row => row[columnName])
        .filter(v => v !== null && v !== undefined && v !== '');

    const totalCount = values.length;
    if (totalCount === 0) {
        // If the column is empty after filtering, it has no variation to plot.
        return 0;
    }

    // 2. Calculate Basic Stats: Unique Count & Cardinality Ratio
    // Use a robust way to count unique values. Stringifying complex types ensures
    // distinct objects/arrays are counted separately.
    const uniqueValues = new Set(values.map(v => typeof v === 'object' ? JSON.stringify(v) : String(v)));
    const uniqueCount = uniqueValues.size;
    const cardinalityRatio = totalCount > 0 ? uniqueCount / totalCount : 0;

    // 3. Identify Likely ID Columns and assign a score of 0
    // Heuristics for identifying likely IDs:
    // A) Every non-empty value is unique AND there are enough data points for this to be statistically significant.
    // B) A very high percentage of non-empty values are unique AND there are enough data points.
    // C) Check if the column name strongly suggests it's an ID (e.g., 'id', '_id', 'uuid'), less reliable but can help.
    const ID_CARDINALITY_THRESHOLD = 0.98; // e.g., if > 98% of non-empty values are unique
    const MIN_ROWS_FOR_ID_CHECK = 30; // Only apply these cardinality heuristics on datasets >= this size
    const ID_NAME_PATTERN = /^(id|_id|uuid|key)$/i; // Common patterns for ID column names

    const isLikelyIdByName = ID_NAME_PATTERN.test(columnName) && uniqueCount > (totalCount * 0.8); // Name suggests ID AND high cardinality
    const isLikelyIdByCardinality = totalCount >= MIN_ROWS_FOR_ID_CHECK &&
                                    (uniqueCount === totalCount || cardinalityRatio >= ID_CARDINALITY_THRESHOLD);


    if (isLikelyIdByName || isLikelyIdByCardinality) {
        // Assign a score of 0 to columns highly likely to be simple unique identifiers.
        // While they technically have high "variation" (uniqueness), this variation isn't
        // what we typically want to visualize in charts showing trends or distributions
        // of features.
        return 0;
    }

    // If the column is not flagged as an ID but has only one unique value among the non-empty values,
    // then it has no variation to plot.
     if (uniqueCount <= 1) {
         return 0;
     }


    // 4. If not a likely ID and has more than one unique value, proceed with variation calculation based on data type.

    // Attempt numeric parsing on the non-empty values extracted earlier.
    const numericValues = values.map(v =>
        typeof v === 'number' ? v :
        (typeof v === 'string' && !isNaN(parseFloat(v)) ? parseFloat(v) : null)
    ).filter(v => v !== null); // Filter out values that could not be parsed as numbers

    // Determine if the column is predominantly numeric.
    // We check the proportion of non-null/undefined/empty values that could be parsed as numbers.
    const proportionNumeric = totalCount > 0 ? numericValues.length / totalCount : 0;

    // If the column is predominantly numeric (e.g., >80% of non-empty values are numeric)
    // and has at least two numeric values (checked by numericUniqueCount), calculate variation.
    if (proportionNumeric > 0.8 && numericValues.length >= 2) {
        // Check for variation *within* the numeric values. If all numeric values are the same, variation is 0.
         const numericUniqueCount = new Set(numericValues).size;
         if (numericUniqueCount <= 1) {
             return 0; // Column is numeric but contains only one distinct numeric value.
         }

        const mean = numericValues.reduce((sum, v) => sum + v, 0) / numericValues.length;

        // If the mean of the numeric values is very close to zero, CV is not stable.
        // In this case, the range (max - min) is a more appropriate measure of variation.
        if (Math.abs(mean) < 0.0001) {
            const min = Math.min(...numericValues);
            const max = Math.max(...numericValues);
            const range = max - min;
             // Return range as score. Ensure it's at least MIN_VARIATION_SCORE if range is > 0.
             // This small floor distinguishes it from 0-scored IDs/constant values.
            return range > 0 ? Math.max(range, MIN_VARIATION_SCORE) : 0;
        }

        // Calculate standard deviation for the numeric values.
        const squaredDiffs = numericValues.map(v => Math.pow(v - mean, 2));
        // Use sample variance (divide by N-1) if we have more than one numeric data point,
        // otherwise variance is 0. This is standard statistical practice for estimating
        // population variance from a sample. Handle case where numericValues.length is 1.
        const variance = numericValues.length > 1 ? squaredDiffs.reduce((sum, v) => sum + v, 0) / (numericValues.length - 1) : 0;
        const stdDev = Math.sqrt(variance);

        // Calculate the Coefficient of Variation (CV = standard deviation / mean).
        // This is a dimensionless measure useful for comparing variability between
        // datasets with different means.
        const cv = stdDev / Math.abs(mean);

        // Return the CV scaled by 100, as in the original function.
        // Handle potential Infinity result if mean is exactly 0 but stdDev > 0 (should be caught by range check, but good practice).
        // Ensure the score is at least MIN_VARIATION_SCORE if the calculated variation (scaled CV) is > 0.
        const scaledCv = isFinite(cv) ? cv * 100 : (stdDev > 0 ? 1000 : 0); // Use a large number for high variation, zero mean
        return scaledCv > 0 ? Math.max(scaledCv, MIN_VARIATION_SCORE) : 0;

    }
    // If the column is not predominantly numeric (it's categorical, string, boolean, mixed types, etc.),
    // measure the distribution of its values using normalized entropy.
    else {
        // We already checked for uniqueCount <= 1 at the start, so we know there is variation here.

        // Count the frequency of each unique value among the non-empty values.
        const valueCounts = {};
        // Use the original 'values' array which includes non-numeric types, stringifying for keys.
        values.forEach(v => {
            const strValue = String(v); // Convert value to string for object keys
            valueCounts[strValue] = (valueCounts[strValue] || 0) + 1;
        });

        // Calculate the Shannon Entropy. Entropy measures the impurity or randomness
        // of the distribution of values. Higher entropy means values are more
        // evenly spread across more categories.
        let entropy = 0;
        for (const value in valueCounts) {
            const probability = valueCounts[value] / totalCount; // Use totalCount of non-empty values
             // Add a check for probability > 0 before taking the logarithm base 2 to avoid errors.
            if (probability > 0) {
               entropy -= probability * Math.log2(probability);
            }
        }

        // Normalize the entropy by the maximum possible entropy for the given number of unique values.
        // Maximum entropy occurs when values are perfectly evenly distributed among categories.
        // Max entropy for N unique values is log2(N). uniqueCount is already calculated.
        const maxEntropy = uniqueCount > 1 ? Math.log2(uniqueCount) : 0; // Should be > 0 because we checked uniqueCount > 1

        // Return the normalized entropy scaled by 100, as in the original function.
        // Normalized entropy is between 0 (no variation) and 1 (maximal evenness).
        // Ensure the score is at least MIN_VARIATION_SCORE if the calculated entropy is > 0.
        const normalizedEntropy = maxEntropy > 0 ? (entropy / maxEntropy) : 0;
        const scaledEntropy = normalizedEntropy * 100;

        return scaledEntropy > 0 ? Math.max(scaledEntropy, MIN_VARIATION_SCORE) : 0;
    }
}

/**
 * Calculate a suitability score for a column to be plotted,
 * prioritizing meaningful variation over simple high cardinality (like IDs).
 * @param {string} columnName - Name of the column to analyze
 * @param {Array} data - Dataset to analyze
 * @returns {number} Suitability score (higher means potentially more interesting
 * for plotting variation/distribution, 0 means likely ID or no variation).
 */
function calculateVariationScore1(columnName, data) {
    // 1. Extract Values, filtering out nulls and undefined
    const values = data.map(row => row[columnName])
        .filter(v => v !== null && v !== undefined);

    const totalCount = values.length;
    if (totalCount === 0) return 0;

    // 2. Calculate Basic Stats: Unique Count & Cardinality Ratio
    // Use a robust way to count unique values, handling potential object/array values
    const uniqueValues = new Set(values.map(v => typeof v === 'object' ? JSON.stringify(v) : String(v)));
    const uniqueCount = uniqueValues.size;
    const cardinalityRatio = totalCount > 0 ? uniqueCount / totalCount : 0;

    // 3. Identify Likely ID Columns and assign a low score
    // If unique count is very high relative to total count, it's likely an ID.
    // Add a minimum totalCount threshold to avoid flagging small datasets incorrectly.
    const ID_CARDINALITY_THRESHOLD = 0.95; // e.g., if > 95% of values are unique
    const MIN_ROWS_FOR_ID_CHECK = 20; // Only apply ID check heuristic on reasonably sized datasets

    const isLikelyId = totalCount >= MIN_ROWS_FOR_ID_CHECK && cardinalityRatio >= ID_CARDINALITY_THRESHOLD;

    if (isLikelyId) {
        // Assign a very low score (e.g., 0) to likely ID columns.
        // This ensures they won't be suggested if you sort by score descending.
        return 0;
    }

    // 4. If not a likely ID, proceed with variation calculation based on type

    // Attempt numeric parsing
    const numericValues = values.map(v =>
        typeof v === 'number' ? v :
        (typeof v === 'string' && !isNaN(parseFloat(v)) ? parseFloat(v) : null)
    ).filter(v => v !== null);

    // If a significant portion are numeric, calculate coefficient of variation (or range)
    // Check if most values are numeric to avoid treating mixed columns as purely numeric
    if (numericValues.length / totalCount > 0.8) { // Heuristic: >80% numeric values
        // Calculate mean
        const mean = numericValues.reduce((sum, v) => sum + v, 0) / numericValues.length;

        // If mean is close to zero, use range instead for variation
        if (Math.abs(mean) < 0.0001) {
            const min = Math.min(...numericValues);
            const max = Math.max(...numericValues);
            // Range is a reasonable variation measure when mean is near zero
            // Scale range score relative to the max possible range (optional, but helps comparability)
            // Or just return range, assuming subsequent comparison makes sense.
            // Let's return range directly or a scaled version. Scaling by max value might be unstable.
            // Let's keep it simple: return range. If range is 0, score is 0.
             return (max - min);
        }

        // Calculate standard deviation
        const squaredDiffs = numericValues.map(v => Math.pow(v - mean, 2));
         // Use totalCount (population variance) or numericValues.length (sample variance). totalCount is fine here.
         // Handle case with single value (variance is 0)
        const variance = totalCount > 1 ? squaredDiffs.reduce((sum, v) => sum + v, 0) / totalCount : 0;
        const stdDev = Math.sqrt(variance);

        // Calculate coefficient of variation (CV)
        // stdDev / mean. Handle mean=0 which was done above. stdDev=0 when no variation.
        const cv = stdDev / Math.abs(mean);

        // Return CV scaled (consistent with original)
        // Handle potential Infinity if stdDev > 0 and mean is exactly 0 (should be caught by range check)
        return isFinite(cv) ? cv * 100 : (stdDev > 0 ? 1000 : 0); // Assign a high score if infinite CV and variation exists

    }
    // For non-numeric or mixed data (categorical, boolean, dates, etc.), measure distribution evenness (entropy)
    else {
        // Count frequency of each value
        const valueCounts = {};
        values.forEach(v => {
            const strValue = String(v); // Use string representation for counting
            valueCounts[strValue] = (valueCounts[strValue] || 0) + 1;
        });

        // Calculate entropy (measure of distribution spread across categories)
        let entropy = 0;
        for (const value in valueCounts) {
            const probability = valueCounts[value] / totalCount;
             // Use Math.log2 and handle probability=0 case
            if (probability > 0) {
               entropy -= probability * Math.log2(probability);
            }
        }

        // Normalize by maximum possible entropy (log2 of number of unique values)
        // This gives a score between 0 (all values same) and 1 (values perfectly spread across unique categories)
        const maxEntropy = uniqueCount > 1 ? Math.log2(uniqueCount) : 0;

        // Return normalized entropy scaled (consistent with original)
        // If maxEntropy is 0 (only 1 unique value), normalized entropy is 0.
        return maxEntropy > 0 ? (entropy / maxEntropy) * 100 : 0; // Scale by 100
    }
}

/**
 * Calculate variation score for a column
 * @param {string} columnName - Name of the column to analyze
 * @param {Array} data - Dataset to analyze
 * @returns {number} Variation score (higher means more variation)
 */
function calculateVariationScore2(columnName, data) {
  // Extract values, filtering out nulls
  const values = data.map(row => row[columnName])
    .filter(v => v !== null && v !== undefined && v !== '');
  
  if (values.length === 0) return 0;
  
  // Check if values are numeric
  const numericValues = values.map(v => 
    typeof v === 'number' ? v : 
    (typeof v === 'string' && !isNaN(parseFloat(v)) ? parseFloat(v) : null)
  ).filter(v => v !== null);
  
  // If we have numeric values, calculate coefficient of variation
  if (numericValues.length > 0) {
    // Calculate mean
    const mean = numericValues.reduce((sum, v) => sum + v, 0) / numericValues.length;
    
    // If mean is close to zero, use range instead
    if (Math.abs(mean) < 0.0001) {
      const min = Math.min(...numericValues);
      const max = Math.max(...numericValues);
      return max - min;
    }
    
    // Calculate standard deviation
    const squaredDiffs = numericValues.map(v => Math.pow(v - mean, 2));
    const variance = squaredDiffs.reduce((sum, v) => sum + v, 0) / numericValues.length;
    const stdDev = Math.sqrt(variance);
    
    // Calculate coefficient of variation (CV)
    const cv = stdDev / Math.abs(mean);
    
    return cv * 100; // Scale for better comparison
  } 
  // For categorical data, measure distribution
  else {
    // Count frequency of each value
    const valueCounts = {};
    values.forEach(v => {
      const strValue = String(v);
      valueCounts[strValue] = (valueCounts[strValue] || 0) + 1;
    });
    
    // Calculate entropy (measure of distribution evenness)
    let entropy = 0;
    for (const value in valueCounts) {
      const probability = valueCounts[value] / values.length;
      entropy -= probability * Math.log2(probability);
    }
    
    // Normalize by maximum possible entropy
    const uniqueValueCount = Object.keys(valueCounts).length;
    const maxEntropy = Math.log2(uniqueValueCount);
    
    // Return normalized entropy
    return maxEntropy > 0 ? (entropy / maxEntropy) * 100 : 0;
  }
}

/**
 * Determine all available visualization types for the data with relaxed criteria
 * @param {Array} data - The parsed data as array of objects
 * @returns {Array} Array of available visualization types
 */
export const getAvailableVisualizationTypes = (data) => {
  if (!data || !Array.isArray(data) || data.length === 0) {
    //console.log('No valid data for visualization type detection');
    return ['table'];
  }
  
  // Always include table view
  const availableTypes = ['table']; 
  
  try {
    // Get all column names
    const columns = Object.keys(data[0]);
    
    if (columns.length === 0) {
      //console.log('No columns found in data');
      return availableTypes;
    }
    
    // Sample up to 30 rows for detection (or all rows if less)
    const sampleSize = Math.min(data.length, 30);
    const sampleData = data.slice(0, sampleSize);
    
    // Calculate variation scores for all columns
    const variationScores = {};
    columns.forEach(column => {
      variationScores[column] = calculateVariationScore(column, sampleData);
    });
    
    //console.log('Column variation scores:', variationScores);
    
    // Check if we have at least one column with significant variation
    const hasHighVariation = Object.values(variationScores).some(score => score > 20);
    
    // Track column types
    const columnTypes = {};
    
    // Analyze each column with relaxed criteria
    columns.forEach(column => {
      // Count different value types in the column
      let numericCount = 0;
      let dateCount = 0;
      let stringCount = 0;
      let nullCount = 0;
      let uniqueValues = new Set();
      
      sampleData.forEach(row => {
        const value = row[column];
        
        if (value === null || value === undefined || value === '') {
          nullCount++;
        } else if (isNumeric(value)) {
          numericCount++;
          uniqueValues.add(String(value));
        } else if (isLikelyDate(value)) {
          dateCount++;
          uniqueValues.add(String(value));
        } else {
          stringCount++;
          uniqueValues.add(String(value));
        }
      });
      
      // Determine column type based on majority with relaxed threshold (50% instead of 70%)
      const totalNonNull = numericCount + dateCount + stringCount;
      
      if (totalNonNull === 0) {
        columnTypes[column] = 'unknown';
      } else if (numericCount / totalNonNull > 0.5) {  // Relaxed from 0.7 to 0.5
        columnTypes[column] = 'numeric';
      } else if (dateCount / totalNonNull > 0.5) {     // Relaxed from 0.7 to 0.5
        columnTypes[column] = 'date';
      } else {
        // Relaxed category detection: more permissive about unique value ratio
        const uniqueRatio = uniqueValues.size / totalNonNull;
        
        if (uniqueRatio < 0.7 || uniqueValues.size <= 20) {  // Relaxed from 0.5 to 0.7 and 15 to 20
          columnTypes[column] = 'category';
        } else {
          columnTypes[column] = 'string';
        }
      }
      
      // Debug logs
      //console.log(`Column "${column}": ${columnTypes[column]} (numeric: ${numericCount}, date: ${dateCount}, string: ${stringCount}, unique: ${uniqueValues.size}, variation: ${variationScores[column].toFixed(2)})`);
    });
    
    // Get arrays of each column type
    const numericColumns = Object.keys(columnTypes).filter(col => columnTypes[col] === 'numeric');
    const dateColumns = Object.keys(columnTypes).filter(col => columnTypes[col] === 'date');
    const categoryColumns = Object.keys(columnTypes).filter(col => columnTypes[col] === 'category');
    const stringColumns = Object.keys(columnTypes).filter(col => columnTypes[col] === 'string');
    
    // Find high-variation numeric columns
    const highVariationNumericColumns = numericColumns
      .filter(col => variationScores[col] > 15)  // Columns with significant variation
      .sort((a, b) => variationScores[b] - variationScores[a]);
    
    //console.log('Numeric columns:', numericColumns);
    //console.log('High variation numeric columns:', highVariationNumericColumns);
    //console.log('Date columns:', dateColumns);
    //console.log('Category columns:', categoryColumns);
    
    // If we have high-variation numeric columns, always offer charts
    if (highVariationNumericColumns.length > 0 && columns.length >= 2) {
      // Line and bar charts are always good for showing variation
      availableTypes.push('line');
      availableTypes.push('bar');
      
      // If we have categories or dates with good distribution, offer pie and stacked-bar
      const goodDistributionColumns = [...categoryColumns, ...dateColumns, ...stringColumns]
        .filter(col => variationScores[col] > 10)
        .sort((a, b) => variationScores[b] - variationScores[a]);
      
      if (goodDistributionColumns.length > 0) {
        availableTypes.push('pie');
        
        // For stacked bar, we need multiple numeric columns or multiple categories
        if (highVariationNumericColumns.length >= 2 || goodDistributionColumns.length >= 2) {
          availableTypes.push('stacked-bar');
        }
      }
    } else {
      // Fall back to the existing relaxed criteria
      
      // For line charts - only need one axis that can serve as x and one numeric column
      if (numericColumns.length > 0 && (dateColumns.length > 0 || categoryColumns.length > 0 || stringColumns.length > 0)) {
        availableTypes.push('line');
      } else if (numericColumns.length >= 2) {
        // We can also use two numeric columns for line charts (one as x-axis)
        availableTypes.push('line');
      }
      
      // For bar charts - similar relaxed criteria as line charts
      if (numericColumns.length > 0 && (dateColumns.length > 0 || categoryColumns.length > 0 || stringColumns.length > 0)) {
        availableTypes.push('bar');
      } else if (numericColumns.length >= 2) {
        availableTypes.push('bar');
      }
      
      // For pie charts - just need something to serve as category and something as value
      if (numericColumns.length > 0 && columns.length >= 2) {
        availableTypes.push('pie');
      }
      
      // For stacked bar - if we have at least 3 columns with one possibly serving as category
      if (columns.length >= 3 && numericColumns.length >= 1 && 
          (dateColumns.length > 0 || categoryColumns.length > 0 || stringColumns.length > 0)) {
        availableTypes.push('stacked-bar');
      }
      
      // Even more relaxed fallback: If we have at least 2 columns, always offer line and bar charts
      if (columns.length >= 2 && !availableTypes.includes('line')) {
        availableTypes.push('line');
        availableTypes.push('bar');
      }
    }
    
    // Limit unique types
    const uniqueTypes = [...new Set(availableTypes)];
    
    //console.log('Available visualization types:', uniqueTypes);
    return uniqueTypes;
  } catch (error) {
    console.error('Error detecting visualization types:', error);
    // Expanded fallback - offer more chart options even on error
    return ['table', 'line', 'bar', 'pie', 'stacked-bar'];
  }
};


/**
 * Generate automatic chart configuration based on data structure
 * with column selection prioritizing high variation
 * @param {Array} data - The data array
 * @param {string} chartType - The chart type ('line', 'bar', 'pie', 'stacked-bar')
 * @returns {Object} Chart configuration object
 */
export const generateChartConfig = (data, chartType) => {
  if (!data || !Array.isArray(data) || data.length === 0) {
    return {};
  }
  
  try {
    // Get all columns
    const columns = Object.keys(data[0] || {});
    
    if (columns.length === 0) {
      return {};
    }
    
    // Calculate variation scores for all columns
    const variationScores = {};
    columns.forEach(column => {
      variationScores[column] = calculateVariationScore(column, data);
    });
    
    //console.log(`Generating config for ${chartType} chart. Variation scores:`, variationScores);
    
    // Analyze columns to find suitable ones for each chart role
    const numericColumns = [];
    const dateColumns = [];
    const categoryColumns = [];
    const stringColumns = [];
    
    const sampleSize = Math.min(data.length, 30);
    const sampleData = data.slice(0, sampleSize);
    
    columns.forEach(column => {
      // Skip obvious ID columns
      if (/^(id|_id|uuid|key)$/i.test(column) && column.length < 5) {
        return;
      }
      
      // Count different types in the column
      let numericCount = 0;
      let dateCount = 0;
      let stringCount = 0;
      
      for (let i = 0; i < sampleData.length; i++) {
        const row = sampleData[i];
        if (!row) continue;
        
        const value = row[column];
        
        if (value === null || value === undefined) continue;
        
        if (isNumeric(value)) {
          numericCount++;
        } else if (isLikelyDate(value)) {
          dateCount++;
        } else {
          stringCount++;
        }
      }
      
      // Determine column type based on majority
      const totalSamples = numericCount + dateCount + stringCount;
      
      if (totalSamples > 0) {
        if (numericCount / totalSamples > 0.5) {
          numericColumns.push(column);
        } else if (dateCount / totalSamples > 0.5) {
          dateColumns.push(column);
        } else if (stringCount / totalSamples > 0) {
          // Check if it has few unique values (category) or many (string)
          const uniqueValues = new Set();
          sampleData.forEach(row => {
            if (row[column] !== null && row[column] !== undefined) {
              uniqueValues.add(String(row[column]));
            }
          });
          
          if (uniqueValues.size <= 20 || uniqueValues.size / totalSamples < 0.7) {
            categoryColumns.push(column);
          } else {
            stringColumns.push(column);
          }
        }
      }
    });
    
    // Log column types for debugging
    //console.log('Column types for config generation:');
    //console.log('  Numeric:', numericColumns);
    //console.log('  Date:', dateColumns);
    //console.log('  Category:', categoryColumns);
    //console.log('  String:', stringColumns);
    
    // Choose the best xAxis and yAxis based on chart type and variation
    let xAxis = null;
    let yAxis = [];
    
    if (chartType === 'line' || chartType === 'bar') {
      // For X-axis selection:
      // 1. Prefer date columns for time series (for line charts)
      // 2. Prefer category columns with good distribution (for bar charts)
      // 3. If no good categories, use low-variation numeric columns
      
      if (chartType === 'line' && dateColumns.length > 0) {
        // For line charts, prefer dates on x-axis
        xAxis = dateColumns[0];
      } else if (categoryColumns.length > 0) {
        // Choose category column with good distribution (high variation score)
        xAxis = categoryColumns.sort((a, b) => 
          variationScores[b] - variationScores[a]
        )[0];
      } else if (stringColumns.length > 0) {
        // Use string column with good distribution
        xAxis = stringColumns.sort((a, b) => 
          variationScores[b] - variationScores[a]
        )[0];
      } else if (numericColumns.length > 1) {
        // Use numeric column with lowest variation as X-axis
        // This is typically an index, year, or other ordinal value
        const sortedByVariation = [...numericColumns].sort((a, b) => 
          variationScores[a] - variationScores[b]
        );
        xAxis = sortedByVariation[0];
        // Remove this column from consideration for Y-axis
        const index = numericColumns.indexOf(xAxis);
        if (index > -1) {
          numericColumns.splice(index, 1);
        }
      } else {
        // Fallback to first column
        xAxis = columns[0];
      }
      
      // For Y-axis, prioritize numeric columns with high variation
      const sortedNumericColumns = [...numericColumns].sort((a, b) => 
        variationScores[b] - variationScores[a]
      );
      
      //console.log('Sorted numeric columns by variation:', 
      //  sortedNumericColumns.map(col => `${col} (${variationScores[col].toFixed(2)})`));
      
      // Take top columns with highest variation (limit to 3 for readability)
      yAxis = sortedNumericColumns.slice(0, 3);
      
      // If no numeric columns with sufficient variation, try other columns
      if (yAxis.length === 0 || variationScores[yAxis[0]] < 5) {
        const otherCols = columns.filter(col => col !== xAxis)
          .sort((a, b) => variationScores[b] - variationScores[a]);
        
        // Add at least one y-axis column
        if (yAxis.length === 0 && otherCols.length > 0) {
          yAxis.push(otherCols[0]);
        }
      }
    }
    else if (chartType === 'stacked-bar') {
      // For stacked bar, similar x-axis selection as regular bar
      if (categoryColumns.length > 0) {
        // Choose category with good distribution
        xAxis = categoryColumns.sort((a, b) => 
          variationScores[b] - variationScores[a]
        )[0];
      } else if (dateColumns.length > 0) {
        xAxis = dateColumns[0];
      } else if (stringColumns.length > 0) {
        xAxis = stringColumns.sort((a, b) => 
          variationScores[b] - variationScores[a]
        )[0];
      } else {
        xAxis = columns[0];
      }
      
      // For stacked bar y-axis, we want multiple numeric columns with variation
      const sortedNumericColumns = [...numericColumns].sort((a, b) => 
        variationScores[b] - variationScores[a]
      );
      
      // Take columns with decent variation (limit to 5 for readability)
      yAxis = sortedNumericColumns
        .filter(col => variationScores[col] > 5) // Only use columns with meaningful variation
        .slice(0, 5);
      
      if (yAxis.length < 2) {
        // Need at least 2 columns for stacking to be meaningful
        // Try categorical columns if numeric ones don't have variation
        const otherCols = columns.filter(col => col !== xAxis)
          .sort((a, b) => variationScores[b] - variationScores[a])
          .slice(0, 4);
        
        // Ensure we have enough y-axis columns for stacking
        while (yAxis.length < 2 && otherCols.length > 0) {
          const nextCol = otherCols.shift();
          if (!yAxis.includes(nextCol)) {
            yAxis.push(nextCol);
          }
        }
      }
    }
    else if (chartType === 'pie') {
      // For pie charts:
      // - nameKey should be a category with good distribution
      // - dataKey should be a numeric column with variation
      let nameKey = null;
      let dataKey = null;
      
      // For nameKey, prioritize categories with good distribution and appropriate number of values
      if (categoryColumns.length > 0) {
        // Find categories with a reasonable number of values for a pie chart (not too many)
        const goodPieCategories = categoryColumns.filter(col => {
          const uniqueValues = new Set();
          sampleData.forEach(row => {
            if (row[col] !== null && row[col] !== undefined) {
              uniqueValues.add(String(row[col]));
            }
          });
          return uniqueValues.size >= 2 && uniqueValues.size <= 10; // Ideal number for pie chart
        });
        
        if (goodPieCategories.length > 0) {
          // Choose the one with best distribution
          nameKey = goodPieCategories.sort((a, b) => 
            variationScores[b] - variationScores[a]
          )[0];
        } else {
          // Fall back to any category
          nameKey = categoryColumns[0];
        }
      } else if (dateColumns.length > 0) {
        nameKey = dateColumns[0];
      } else if (stringColumns.length > 0) {
        nameKey = stringColumns[0];
      } else {
        nameKey = columns[0];
      }
      
      // For dataKey, prioritize numeric columns with high variation
      if (numericColumns.length > 0) {
        dataKey = numericColumns.sort((a, b) => 
          variationScores[b] - variationScores[a]
        )[0];
      } else {
        // Fall back to any non-nameKey column
        const otherCols = columns.filter(col => col !== nameKey);
        dataKey = otherCols.length > 0 ? otherCols[0] : columns[0];
      }
      
      return {
        nameKey: nameKey,
        dataKey: dataKey,
        height: '350px'
      };
    }
    
    // Generate configuration object for line/bar/stacked-bar
    if (chartType === 'line' || chartType === 'bar' || chartType === 'stacked-bar') {
      // Ensure we have at least one y-axis column
      if (yAxis.length === 0) {
        // Use any column that's not the x-axis
        const otherColumns = columns.filter(col => col !== xAxis);
        if (otherColumns.length > 0) {
          yAxis.push(otherColumns[0]);
        } else {
          // If no other columns, use x-axis as y-axis as well
          yAxis.push(xAxis);
        }
      }
      
      return {
        xAxis: xAxis,
        yAxis: yAxis,
        height: '350px'
      };
    }
    
    return {
      xAxis: columns[0],
      yAxis: [columns.length > 1 ? columns[1] : columns[0]],
      nameKey: columns[0],
      dataKey: columns.length > 1 ? columns[1] : columns[0],
      height: '350px'
    };
  } catch (error) {
    console.error('Error generating chart config:', error);
    return {}; 
  }
};

/**
 * Create a visualization object from data
 * @param {Array} data - The data array
 * @param {string} title - The title for the visualization
 * @param {string} [preferredType] - Preferred visualization type
 * @returns {Object} Visualization object
 */
export const createVisualization = (data, title, preferredType = null) => {
  if (!data || !Array.isArray(data) || data.length === 0) {
    console.warn('Cannot create visualization: No data provided');
    return {
      type: 'table',
      data: [],
      title: title || 'No Data',
      config: {},  // Empty config object to prevent null errors
      availableTypes: ['table']
    };
  }
  
  try {
    // Get available visualization types
    const availableTypes = getAvailableVisualizationTypes(data);
    
    // Determine best type (use preferred if available, otherwise use first available)
    let bestType = 'table'; // Default to table
    
    if (preferredType && availableTypes.includes(preferredType)) {
      bestType = preferredType;
    } else if (availableTypes.length > 0 && availableTypes[0] !== 'table') {
      bestType = availableTypes[0];
    }
    
    // Generate appropriate config for the selected type
    const config = generateChartConfig(data, bestType) || {};
    
    // Create visualization object
    return {
      type: bestType,
      data: data,
      title: title || 'Data Visualization',
      config: config,
      availableTypes: availableTypes
    };
  } catch (error) {
    console.error('Error creating visualization:', error);
    
    // Fallback to table view on error
    return {
      type: 'table',
      data: data,
      title: title || 'Data Visualization',
      config: {}, // Empty config to prevent null errors
      availableTypes: ['table']
    };
  }
};

/**
 * Extract data from a GraphQL query result
 * @param {Object} queryData - The GraphQL query result
 * @returns {Array|null} Extracted data array or null if no valid array found
 */
export const extractDataFromQuery = (queryData) => {
  if (!queryData) return null;
  
  try {
    //console.log('Extracting data from query:', queryData);
    
    // Handle different response structures
    const data = queryData.data || queryData;
    
    // Case 1: Direct array in the response
    if (Array.isArray(data)) {
      //console.log('Direct array found, returning it');
      return data;
    }
    
    // Case 2: First-level property is an array
    for (const key in data) {
      if (Array.isArray(data[key])) {
        //console.log(`Found array at data.${key}, length:`, data[key].length);
        return data[key];
      }
    }
    
    // Case 3: Nested structure like data.entityName.items
    for (const key in data) {
      if (data[key] && typeof data[key] === 'object') {
        // Check all properties of this nested object
        for (const nestedKey in data[key]) {
          if (Array.isArray(data[key][nestedKey])) {
            //console.log(`Found array at data.${key}.${nestedKey}, length:`, data[key][nestedKey].length);
            return data[key][nestedKey];
          }
          
          // One more level of nesting (common in some GraphQL responses)
          if (data[key][nestedKey] && typeof data[key][nestedKey] === 'object') {
            for (const deepKey in data[key][nestedKey]) {
              if (Array.isArray(data[key][nestedKey][deepKey])) {
                //console.log(`Found array at data.${key}.${nestedKey}.${deepKey}`);
                return data[key][nestedKey][deepKey];
              }
            }
          }
        }
      }
    }
    
    // Case 4: Handle special case of pagination structures (common in GraphQL)
    // Look for patterns like { edges: [], nodes: [] } or { items: [], results: [] }
    const paginationKeys = ['edges', 'nodes', 'items', 'results', 'data', 'records'];
    
    for (const key in data) {
      if (data[key] && typeof data[key] === 'object') {
        for (const pagKey of paginationKeys) {
          if (Array.isArray(data[key][pagKey])) {
            //console.log(`Found pagination array at data.${key}.${pagKey}`);
            return data[key][pagKey];
          }
        }
      }
    }
    
    //console.log('No valid data array found in GraphQL response');
    return null;
  } catch (error) {
    console.error('Error extracting data from query:', error);
    return null;
  }
};

export default {
  getAvailableVisualizationTypes,
  generateChartConfig,
  createVisualization,
  extractDataFromQuery,
  CHART_COLORS
};
