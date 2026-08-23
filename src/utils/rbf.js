function phi(r) {
  if (r === 0) return 0;
  return r * r * Math.log(r);
}

function createMatrix(rows, cols) {
  const m = new Array(rows);
  for (let i = 0; i < rows; i++) {
    m[i] = new Float64Array(cols);
  }
  return m;
}

function solve(A, b) {
  const n = b.length;
  const m = createMatrix(n, n + 1);

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      m[i][j] = A[i][j];
    }
    m[i][n] = b[i];
  }

  for (let col = 0; col < n; col++) {
    let maxVal = Math.abs(m[col][col]);
    let maxRow = col;
    for (let row = col + 1; row < n; row++) {
      const val = Math.abs(m[row][col]);
      if (val > maxVal) {
        maxVal = val;
        maxRow = row;
      }
    }
    if (maxVal < 1e-12) continue;
    if (maxRow !== col) {
      const tmp = m[col];
      m[col] = m[maxRow];
      m[maxRow] = tmp;
    }

    for (let row = col + 1; row < n; row++) {
      const factor = m[row][col] / m[col][col];
      for (let j = col; j <= n; j++) {
        m[row][j] -= factor * m[col][j];
      }
    }
  }

  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let sum = m[i][n];
    for (let j = i + 1; j < n; j++) {
      sum -= m[i][j] * x[j];
    }
    x[i] = sum / m[i][i];
  }
  return x;
}

export function createScalarRBF(sourcePoints, targetValues) {
  const n = sourcePoints.length;
  const N = n + 3;
  const K = createMatrix(N, N);

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const dx = sourcePoints[i][0] - sourcePoints[j][0];
      const dy = sourcePoints[i][1] - sourcePoints[j][1];
      K[i][j] = phi(Math.sqrt(dx * dx + dy * dy));
    }
    K[i][n] = 1;
    K[i][n + 1] = sourcePoints[i][0];
    K[i][n + 2] = sourcePoints[i][1];
  }
  for (let j = 0; j < n; j++) {
    K[n][j] = 1;
    K[n + 1][j] = sourcePoints[j][0];
    K[n + 2][j] = sourcePoints[j][1];
  }

  const b = new Float64Array(N);
  for (let i = 0; i < n; i++) b[i] = targetValues[i];

  const weights = solve(K, b);
  const w = weights.slice(0, n);
  const affine = [weights[n], weights[n + 1], weights[n + 2]];

  return function warp(point) {
    let val = affine[0] + affine[1] * point[0] + affine[2] * point[1];
    for (let i = 0; i < n; i++) {
      const dx = point[0] - sourcePoints[i][0];
      const dy = point[1] - sourcePoints[i][1];
      val += w[i] * phi(Math.sqrt(dx * dx + dy * dy));
    }
    return val;
  };
}

export function createTPS(sourcePoints, targetPoints) {
  const n = sourcePoints.length;
  const N = n + 3;
  const K = createMatrix(N, N);

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const dx = sourcePoints[i][0] - sourcePoints[j][0];
      const dy = sourcePoints[i][1] - sourcePoints[j][1];
      K[i][j] = phi(Math.sqrt(dx * dx + dy * dy));
    }
    K[i][n] = 1;
    K[i][n + 1] = sourcePoints[i][0];
    K[i][n + 2] = sourcePoints[i][1];
  }
  for (let j = 0; j < n; j++) {
    K[n][j] = 1;
    K[n + 1][j] = sourcePoints[j][0];
    K[n + 2][j] = sourcePoints[j][1];
  }

  const bX = new Float64Array(N);
  const bY = new Float64Array(N);
  for (let i = 0; i < n; i++) {
    bX[i] = targetPoints[i][0];
    bY[i] = targetPoints[i][1];
  }

  const weightsX = solve(K, bX);
  const weightsY = solve(K, bY);

  const wx = weightsX.slice(0, n);
  const wy = weightsY.slice(0, n);
  const affineX = [weightsX[n], weightsX[n + 1], weightsX[n + 2]];
  const affineY = [weightsY[n], weightsY[n + 1], weightsY[n + 2]];

  return function warp(point) {
    let x = affineX[0] + affineX[1] * point[0] + affineX[2] * point[1];
    let y = affineY[0] + affineY[1] * point[0] + affineY[2] * point[1];

    for (let i = 0; i < n; i++) {
      const dx = point[0] - sourcePoints[i][0];
      const dy = point[1] - sourcePoints[i][1];
      const r = Math.sqrt(dx * dx + dy * dy);
      const p = phi(r);
      x += wx[i] * p;
      y += wy[i] * p;
    }

    return [
      Math.min(1, Math.max(0, x)),
      Math.min(1, Math.max(0, y))
    ];
  };
}
