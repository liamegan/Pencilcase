const pathOf = ({ points, closed }) => `M${points.map((point) => point.join(" ")).join("L")}${closed ? "Z" : ""}`

export { pathOf }
